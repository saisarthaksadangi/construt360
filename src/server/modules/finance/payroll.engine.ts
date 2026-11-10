// Payroll arithmetic. Statutory amounts come only from the validated
// compliance version passed in. Attendance weights are classification
// factors (a half day is half a day), not tax rules.

import { BadRequestError } from "../../core/errors/app-error";
import { buildTaxLines, sumKind } from "./compliance";
import type { ComplianceVersion, TaxLine } from "./finance.types";
import {
  addMoney,
  hourlyAmount,
  isNegativeMoney,
  isZeroMoney,
  minMoney,
  money,
  multiplyQuantityPrice,
  prorate,
  subtractMoney,
  ZERO,
  ZERO_QTY,
  type Money,
  type Quantity,
  type Rate,
} from "./money";

export interface AttendanceFact {
  status: "PRESENT" | "HALF_DAY" | "ABSENT" | "OVERTIME" | "ON_LEAVE" | "REGULARIZED";
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  regularMinutes: number;
  overtimeMinutes: number;
}

export interface AttendanceSummary {
  payableDays: string;
  regularMinutes: number;
  overtimeMinutes: number;
}

export interface WageRates {
  wageType: "MONTHLY" | "DAILY" | "HOURLY" | "PIECE";
  monthlyBasic: Money;
  hra: Money;
  conveyanceAllowance: Money;
  siteAllowance: Money;
  specialAllowance: Money;
  dailyRate: Money;
  hourlyRate: Money;
  pieceRate: Money;
  overtimeMultiplier: Rate;
}

export interface PayrollAdjustments {
  incentives: Money;
  deductions: Money;
  adjustments: Money;
  pieceQuantity: Quantity;
  availableAdvance: Money;
}

export interface PayslipComputation {
  payableDays: string;
  regularMinutes: number;
  overtimeMinutes: number;
  pieceQuantity: Quantity;
  basicEarnings: Money;
  allowancesTotal: Money;
  overtimeEarnings: Money;
  incentives: Money;
  adjustments: Money;
  grossEarnings: Money;
  statutoryDeductions: TaxLine[];
  employerContributions: TaxLine[];
  advanceDeduction: Money;
  otherDeductions: Money;
  totalDeductions: Money;
  netPayable: Money;
  unappliedAdvance: Money;
}

const FULL_DAY = new Set(["PRESENT", "REGULARIZED", "OVERTIME"]);

export function summarizeAttendance(sessions: AttendanceFact[]): AttendanceSummary {
  let payableDays = ZERO;
  let regularMinutes = 0;
  let overtimeMinutes = 0;
  for (const session of sessions) {
    if (session.approvalStatus !== "APPROVED") continue;
    if (FULL_DAY.has(session.status)) payableDays = addMoney(payableDays, "1.00");
    else if (session.status === "HALF_DAY") payableDays = addMoney(payableDays, "0.50");
    regularMinutes += session.regularMinutes;
    overtimeMinutes += session.overtimeMinutes;
  }
  return { payableDays, regularMinutes, overtimeMinutes };
}

function scaleMonthly(amount: Money, payableDays: string, dayDivisor: string): Money {
  if (dayDivisor === ZERO) return ZERO;
  return prorate(amount, payableDays, dayDivisor);
}

export function calculatePayslip(input: {
  rates: WageRates;
  attendance: AttendanceSummary;
  adjustments: PayrollAdjustments;
  dayDivisor: string;
  compliance: ComplianceVersion;
}): PayslipComputation {
  const { rates, attendance, adjustments } = input;
  let basic = ZERO;
  let allowances = ZERO;
  let overtime = ZERO;
  const pieceQuantity = rates.wageType === "PIECE" ? adjustments.pieceQuantity : ZERO_QTY;

  if (rates.wageType === "MONTHLY") {
    basic = scaleMonthly(rates.monthlyBasic, attendance.payableDays, input.dayDivisor);
    allowances = [
      rates.hra,
      rates.conveyanceAllowance,
      rates.siteAllowance,
      rates.specialAllowance,
    ].reduce((total, amount) => addMoney(total, scaleMonthly(amount, attendance.payableDays, input.dayDivisor)), ZERO);
  } else if (rates.wageType === "DAILY") {
    basic = prorate(rates.dailyRate, attendance.payableDays, "1.00");
  } else if (rates.wageType === "HOURLY") {
    basic = hourlyAmount(attendance.regularMinutes, rates.hourlyRate, "1.0000");
  } else {
    basic = multiplyQuantityPrice(pieceQuantity, rates.pieceRate);
  }

  if (attendance.overtimeMinutes > 0) {
    if (isZeroMoney(rates.hourlyRate)) {
      throw new BadRequestError("Overtime requires an hourly rate on the wage profile. No rate is assumed.");
    }
    overtime = hourlyAmount(attendance.overtimeMinutes, rates.hourlyRate, rates.overtimeMultiplier);
  }

  const earned = addMoney(addMoney(basic, allowances), overtime);
  const grossBeforeAdjustment = addMoney(earned, adjustments.incentives);
  const grossEarnings = addMoney(grossBeforeAdjustment, adjustments.adjustments);

  const bases = { taxable: grossEarnings, gross: grossEarnings, basic };
  const lines = buildTaxLines(input.compliance, "PAYROLL", "ANY", bases);
  const statutoryDeductions = lines.filter((line) => line.kind === "STATUTORY_EMPLOYEE");
  const employerContributions = lines.filter((line) => line.kind === "STATUTORY_EMPLOYER");
  const statutoryTotal = sumKind(statutoryDeductions, "STATUTORY_EMPLOYEE");

  const afterStatutory = subtractMoney(subtractMoney(grossEarnings, statutoryTotal), adjustments.deductions);
  const advanceRoom = compareNonNegative(afterStatutory);
  const advanceDeduction = minMoney(adjustments.availableAdvance, advanceRoom);
  const totalDeductions = addMoney(addMoney(statutoryTotal, adjustments.deductions), advanceDeduction);
  const netPayable = subtractMoney(grossEarnings, totalDeductions);
  if (isNegativeMoney(grossEarnings) || isNegativeMoney(netPayable)) {
    throw new BadRequestError("Calculated net pay is negative. Reduce deductions or review the salary adjustment.");
  }
  const unappliedAdvance = subtractMoney(adjustments.availableAdvance, advanceDeduction);

  return {
    payableDays: attendance.payableDays,
    regularMinutes: attendance.regularMinutes,
    overtimeMinutes: attendance.overtimeMinutes,
    pieceQuantity,
    basicEarnings: basic,
    allowancesTotal: allowances,
    overtimeEarnings: overtime,
    incentives: adjustments.incentives,
    adjustments: adjustments.adjustments,
    grossEarnings,
    statutoryDeductions,
    employerContributions,
    advanceDeduction,
    otherDeductions: adjustments.deductions,
    totalDeductions,
    netPayable,
    unappliedAdvance,
  };
}

function compareNonNegative(value: Money): Money {
  return money(value).startsWith("-") ? ZERO : money(value);
}
