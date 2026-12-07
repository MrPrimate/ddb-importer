import WeaponProperties from "./_WeaponProperties";
import { itemFeature, offMidiHitPath, weaponStrike } from "./_ItemActivities";

/**
 * Vigilus (The Griffon's Saddlebag: Book One): a Hand Crossbow whose spring-loaded case holds six Bolts, ignoring the
 * Loading property while it has any (the property removed; the case's count is tracked by hand, reloading it with a
 * Utilize action). A Magic action deploys it as a Tiny turret in your space (Deploy the Turret: AC 12, HP 30, Immunity
 * to Poison and Psychic damage, chirping when an Invisible creature first comes within 30 feet). Within 30 feet of it,
 * a Bonus Action commands it to attack a target within 30 feet of it as if you held it (Turret Shot); a Bonus Action in
 * its space retrieves it (Retrieve the Turret).
 */
export default class Vigilus extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const shot = weaponStrike("Turret Shot", {
      parts: [],
      condition: "While you're within 30 feet of the deployed crossbow: it attacks a target you can see within 30 feet of it as if you were holding it, loading the next Bolt from its case. AC5e judges close-range Disadvantage from your position: change it by hand when the turret is elsewhere",
      requireMagic: true,
    });
    if (shot.build) shot.build.activationOverride = { ...shot.build.activationOverride, type: "bonus", value: 1 };
    // measured from the turret, not the wielder: a special range keeps AC5e from checking it against your token
    foundry.utils.setProperty(shot, "overrides.data.range", { value: null, long: null, units: "spec", special: "A target within 30 feet of the turret", override: true });
    return [
      offMidiHitPath(itemFeature("Deploy the Turret", {
        activationType: "action",
        condition: "Unfold the crossbow's legs and plant it on the ground in your space as a Tiny turret: AC 12, HP 30, Immunity to Poison and Psychic damage. At 0 Hit Points it falls over and can't be deployed or used this way for 1 minute. It chirps (audible to 100 feet) the first time an Invisible creature other than you enters a space within 30 feet of it",
      })),
      shot,
      offMidiHitPath(itemFeature("Retrieve the Turret", {
        activationType: "bonus",
        condition: "While you're in the deployed crossbow's space",
      })),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[] };
        system.properties = (system.properties ?? []).filter((property) => property !== "lod");
      },
    };
  }

}
