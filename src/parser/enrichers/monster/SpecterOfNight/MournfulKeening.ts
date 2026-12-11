import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A creature marked for death can't regain hit points, has Disadvantage on death saves, and attack
 * rolls against it have Advantage (AC5e / midi-qol grants) for 1 minute; the parser's effect
 * carries only the healing. Remove curse ending it early is by hand.
 */
export default class MournfulKeening extends _MonsterFeatureSupport {

  get marks(): boolean {
    return (/\bmarked for death\b[^.]*?\bcan't regain hit points\b[^.]*\bdisadvantage on death saving throws\b[^.]*\battack rolls against it\b[^.]*\badvantage\b/i).test(this.text);
  }

  override get clearAutoEffects(): boolean {
    return this.marks;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.marks) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Marked for Death",
        activityTypesMatch: ["save"],
        changes: [C.damageImmunityChange("healing"), C.disadvantageDeathSaveChange()],
        ac5eChanges: [C.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
        midiChanges: [C.unsignedAddChange("1", 20, "flags.midi-qol.grants.advantage.attack.all")],
        options: {
          durationSeconds: 60,
          description: "Can't regain hit points, has Disadvantage on death saving throws, and attack rolls against it have Advantage, for 1 minute or until a remove curse spell or similar magic targets it.",
        },
      },
    ];
  }

}
