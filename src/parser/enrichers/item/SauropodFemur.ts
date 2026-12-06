import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Sauropod Femur (Dr Dhrolin's Dictionary of Dinosaurs), the mace and maul records: the weapon
 * weighs half as much as usual, which DDB's records don't apply. DDB's "Varies" root has no
 * weight to halve.
 */
export default class SauropodFemur extends DDBEnricherData {

  override get override(): IDDBOverrideData | null {
    const weight = (this.data.system as { weight?: { value?: number; units?: string } } | undefined)?.weight;
    if (!weight?.value) return null;
    return { data: { system: { weight: { value: weight.value / 2, units: weight.units ?? "lb" } } } };
  }

}
