// Applies a tenant's versioned compliance configuration.
// This module does not contain statutory rates. Every percentage and flat
// amount is read from the validated version supplied by the caller.

import { BadRequestError } from "../../core/errors/app-error";
import type { ComplianceAppliesTo, ComplianceComponent, ComplianceVersion, SupplyScope, TaxLine } from "./finance.types";
import { addMoney, isNegativeMoney, money, percentOf, ZERO } from "./money";

export interface ComponentBases {
  taxable: string;
  gross: string;
  basic: string;
}

export function assertProfessionallyValidated(version: ComplianceVersion): void {
  if (version.status !== "VALIDATED" || !version.professionallyValidated) {
    throw new BadRequestError(
      `Compliance version '${version.code}' v${version.versionNumber} must be professionally validated before it can be applied`
    );
  }
}

export function selectComponents(
  version: ComplianceVersion,
  appliesTo: ComplianceAppliesTo,
  supplyScope: SupplyScope
): ComplianceComponent[] {
  assertProfessionallyValidated(version);
  return version.components.filter((component) => {
    if (!component.appliesTo.includes(appliesTo)) return false;
    if (component.supplyScope !== "ANY" && component.supplyScope !== supplyScope) return false;
    return true;
  });
}

export function componentAmount(bases: ComponentBases, component: ComplianceComponent): string {
  if (component.basis === "FIXED") {
    if (!component.flatAmount) {
      throw new BadRequestError(`Component '${component.code}' is FIXED but has no flat amount in configuration`);
    }
    return money(component.flatAmount);
  }
  if (!component.ratePercent) {
    throw new BadRequestError(`Component '${component.code}' requires a configured rate`);
  }
  const base = component.basis === "BASIC" ? bases.basic : component.basis === "GROSS" ? bases.gross : bases.taxable;
  return percentOf(base, component.ratePercent);
}

export function buildTaxLines(
  version: ComplianceVersion,
  appliesTo: ComplianceAppliesTo,
  supplyScope: SupplyScope,
  bases: ComponentBases
): TaxLine[] {
  return selectComponents(version, appliesTo, supplyScope).map((component) => ({
    code: component.code,
    name: component.name,
    kind: component.kind,
    basis: component.basis,
    ratePercent: component.ratePercent,
    flatAmount: component.flatAmount,
    amount: componentAmount(bases, component),
  }));
}

export function sumKind(lines: TaxLine[], kind: TaxLine["kind"]): string {
  return lines.filter((line) => line.kind === kind).reduce((total, line) => addMoney(total, line.amount), ZERO);
}

export function assertComponentShape(component: ComplianceComponent): void {
  const hasRate = component.ratePercent !== null;
  const hasFlat = component.flatAmount !== null;
  if (component.basis === "FIXED") {
    if (!hasFlat || hasRate) {
      throw new BadRequestError(`Fixed component '${component.code}' must carry only a flat amount`);
    }
    if (isNegativeMoney(component.flatAmount!)) {
      throw new BadRequestError(`Component '${component.code}' cannot be negative`);
    }
    return;
  }
  if (!hasRate || hasFlat) {
    throw new BadRequestError(`Rated component '${component.code}' must carry only a rate`);
  }
  if (isNegativeMoney(money(component.ratePercent!))) {
    throw new BadRequestError(`Component '${component.code}' cannot have a negative rate`);
  }
  if (component.appliesTo.length === 0) {
    throw new BadRequestError(`Component '${component.code}' must declare where it applies`);
  }
}
