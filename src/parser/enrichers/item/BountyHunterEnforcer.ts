import WeaponProperties from "./_WeaponProperties";
import { itemActivityId, itemCheck, itemFeature } from "./_ItemActivities";

/**
 * Bounty Hunter Enforcer (The Griffon's Saddlebag: Book One): a spear dealing bludgeoning damage
 * with a spring-loaded net. After a melee hit, a bonus action deploys it (Deploy Net): a Large or
 * smaller target is Restrained, by the Net's rules (escape DC 10). Prime Net arms it to deploy on
 * the next hit, thrown or swung (Primed Net applies it then, no action), and Escape the Net is the
 * Net's DC 10 Strength (Athletics) check. Retract Net releases what it holds. Attacks have
 * Disadvantage while it is out, and none while it holds something (text).
 */
export default class BountyHunterEnforcer extends WeaponProperties {

  static DEPLOY = "Deploy Net";

  static PRIMED = "Primed Net";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const activities = [
      itemFeature(BountyHunterEnforcer.DEPLOY, {
        activationType: "bonus",
        condition: "When you hit a target with a melee attack using the spear: a Large or smaller target is Restrained by the net. Your spear attacks have Disadvantage while the net is out and can't be made while it holds something",
        targetCreature: true,
        rangeSpecial: "The creature you hit",
        effects: true,
      }),
      itemFeature("Prime Net", {
        activationType: "bonus",
        condition: "The net deploys the next time the spear hits a target, thrown or swung: use Primed Net on that hit",
      }),
      itemFeature(BountyHunterEnforcer.PRIMED, {
        condition: "The primed spear hits a target, thrown or swung (no action): a Large or smaller target is Restrained by the net",
        targetCreature: true,
        rangeSpecial: "The creature you hit",
        effects: true,
      }),
      itemCheck("Escape the Net", {
        ability: "str",
        skill: "ath",
        dc: "10",
        condition: "An action by the netted creature, or by a creature within 5 feet of it, frees it on a success (the Net's rules). Destroying the net (AC 10, 5 HP, Immunity to Bludgeoning, Poison and Psychic damage) also frees it",
      }),
      itemFeature("Retract Net", {
        activationType: "action",
        condition: "Utilize action: retract and reset the net, releasing anything it holds. A net detached from the spear is destroyed; attaching a new one takes 1 minute",
      }),
    ];
    // the net follows only a chosen hit; midi would otherwise deploy it on every one
    for (const activity of activities) {
      foundry.utils.setProperty(activity, "overrides.data.midiProperties", { otherActivityCompatible: false });
    }
    // "Prime Net" and "Primed Net" truncate to the same 16-character id
    const primed = activities.find((activity) => activity.init?.name === BountyHunterEnforcer.PRIMED);
    if (primed?.init) primed.init.id = itemActivityId("Primed Net On Hit");
    // the check is the netted creature's, not a target at the spear's thrown range
    const escape = activities.find((activity) => activity.init?.name === "Escape the Net");
    if (escape) foundry.utils.setProperty(escape, "overrides.data.range", { value: null, units: "spec", special: "The netted creature", override: true });
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Bounty Hunter Enforcer: Netted",
      activitiesMatch: [BountyHunterEnforcer.DEPLOY, BountyHunterEnforcer.PRIMED],
      statuses: ["Restrained"],
      options: {
        transfer: false,
        description: "Restrained by the spear's net until freed (an action by it or a creature within 5 feet of it, and a DC 10 Strength (Athletics) check), until the net is destroyed (AC 10, 5 HP, Immunity to Bludgeoning, Poison and Psychic damage), or until the net is retracted.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      data: { system: { damage: { base: { types: ["bludgeoning"] } } } },
    };
  }

}
