import WeaponProperties from "./_WeaponProperties";
import { dropCastFallbacks, objectFormTransform, offMidiHitPath, ownUseCastFallbacks, setItemCastDetails } from "./_ItemActivities";

/**
 * Coil Crook (The Griffon's Saddlebag: Book One): a bonus action and command word loosen the staff
 * into 10 feet of rope and back (a self-targeted Transform enchant, "(Rope)", which can't attack); a
 * spellcasting focus in either form. Once per dawn, holding it casts rope trick with it as the rope
 * (DDB's cast).
 */
export default class CoilCrook extends WeaponProperties {

  get rope(): ReturnType<typeof objectFormTransform> {
    return objectFormTransform({
      form: "Rope",
      activationType: "bonus",
      condition: "Speak the command word: the staff loosens into a 10-foot rope, or the rope untangles back into the staff. It is a spellcasting focus in either form",
    });
  }

  get itemActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [this.rope.activity];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [this.rope.effect];
  }

  // fallbacks for DDB's casts, dropped in cleanup when the spell links
  get castFallbackActivities(): IDDBAdditionalActivity[] {
    return ownUseCastFallbacks([{ spell: "Rope Trick", activation: { type: "action", value: 1, condition: "While holding the staff, which is the spell's rope" } }])
      .map(offMidiHitPath);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [...this.itemActivities, ...this.castFallbackActivities];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Rope Trick": { activation: { type: "action", value: 1, condition: "While holding the staff, which is the spell's rope" } },
    });
    dropCastFallbacks(this, ["Rope Trick"]);
  }

}
