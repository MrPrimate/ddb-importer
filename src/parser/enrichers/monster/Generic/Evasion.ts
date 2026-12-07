import DDBEnricherData from "../../data/DDBEnricherData";

export default class Evasion extends DDBEnricherData {

  get text(): string {
    return (this.ddbParser?.strippedHtml ?? "").replace(/\s+/g, " ");
  }

  // "provided it doesn't have the Incapacitated condition" names a status the trait never applies;
  // monster features drop text-read conditions through clearAutoEffects only
  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    // the Giant Skeleton's "a saving throw to take only half damage" names no ability
    const ability = (/dexterity saving throw/i).test(this.text) ? "dex" : "all";
    const incapacitated = (/incapacitated/i).test(this.text);
    // midi evaluates the flag as a condition on the saving creature: only a save whose success halves
    // the damage, and not while Incapacitated when the trait says so. `activity` is the workflow's
    // primary activity (an attack, when the save is a linked one), so the save is `saveActivity`
    const condition = `workflow?.saveActivity?.damage?.onSave === "half"${incapacitated ? " && !target.statuses?.incapacitated" : ""}`;
    return [
      {
        options: {
          transfer: true,
          description: `Midi-QOL's superSaver on saves that deal half damage on a success: no damage on a successful save and half on a failed one${incapacitated ? ", unless the creature has the Incapacitated condition" : ""}.`,
        },
        // Avoidance shares the rule
        name: this.name,
        midiOnly: true,
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange(condition, 20, `flags.midi-qol.superSaver.${ability}`),
        ],
      },
    ];
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

}
