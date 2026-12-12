import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch } from "../data/ActivityShapes";

/**
 * Bigby Presents: Glory of the Giants Strike of the Giants, one feat definition per strike. DDB's
 * action carries the activity and its effects, which the feat copies. Each strike's save uses its
 * own ability (Cloud: Wisdom; Frost, Storm: Constitution; Hill, Stone: Strength), and the DC is
 * 8 + Proficiency Bonus + "your Strength or Constitution modifier", a choice made at use rather than
 * a recorded pick, so it takes the better of the two. Hill Strike's extra die is the weapon's type,
 * offered as the three weapon damage types.
 */
export default class StrikeOfTheGiants extends DDBEnricherData {

  static SAVE_ABILITIES: Record<string, string> = {
    "Cloud Strike": "wis",
    "Frost Strike": "con",
    "Hill Strike": "str",
    "Stone Strike": "str",
    "Storm Strike": "con",
  };

  get strikeName(): string {
    return this.nameArray[1].trim();
  }

  override get type(): IDDBActivityType | null {
    if (!this.isAction) return DDBEnricherData.ACTIVITY_TYPES.NONE;
    if ([
      "Strike of the Giants: Fire Strike",
    ].includes(this.name)) return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }


  override get activity(): IDDBActivityData {
    const strikeName = this.strikeName;
    const saveAbility = StrikeOfTheGiants.SAVE_ABILITIES[strikeName];
    return {
      name: strikeName,
      data: {
        damage: damagePatch({
          onSave: "full",
          parts: strikeName === "Hill Strike"
            ? [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["bludgeoning", "piercing", "slashing"] })]
            : undefined,
        }),
        ...(saveAbility
          ? {
            save: activitySave({
              ability: [saveAbility],
              dc: "8 + @prof + max(@abilities.str.mod, @abilities.con.mod)",
            }),
          }
          : {}),
      },
    };
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return false;
  }

  override get addAutoAdditionalActivities(): boolean {
    return true;
  }

  get nameArray(): string[] {
    if (this.name.includes(":")) return this.name.split(":");
    return this.name.replace(")", "").split("(");
  }

  get defaultActionName(): string {
    const nameArray = this.nameArray;
    return `${nameArray[0].trim()}: ${nameArray[1].trim()}`;
  }

  override get builtFeaturesFromActionFilters(): any[] {
    if (this.isAction) return [];
    return [
      this.defaultActionName,
    ];
  }

  override get override(): IDDBOverrideData | null {
    if (this.isAction) return null;
    const activity = this.ddbEnricher.defaultActionFeatures[this.defaultActionName][0];

    return {
      data: {
        effects: activity.effects,
        system: {
          description: activity.system.description,
        },
      },
    };
  }

  // the feat's text names every strike's condition, so its parsed status effect is dropped; a full
  // clearAutoEffects would also strip the merged action activities' links to their own effects
  override get clearAutoStatusEffect(): boolean {
    return !this.isAction;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isAction) return [];
    const results: IDDBEffectHint[] = [];

    const strikeDamage: Record<string, string> = {
      "Cloud Strike": "1d4[thunder]",
      "Fire Strike": "1d10[fire]",
      "Frost Strike": "1d6[cold]",
      "Hill Strike": "1d6",
      "Stone Strike": "1d6[force]",
      "Storm Strike": "1d6[lightning]",
    };
    const strikeName = this.nameArray[1].trim();
    const damage = strikeDamage[strikeName];
    if (damage) {
      results.push({
        name: `${this.name} (Automation)`,
        ac5eOnly: true,
        options: {
          transfer: true,
          description: "Optional once per turn extra damage on a hit with a melee weapon attack or a thrown ranged weapon attack. Apply the save manually.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            `bonus=${damage}; oncePerTurn; optin; actionType.mwak || (actionType.rwak && itemProperties.thr)`,
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
      });
    }

    switch (this.name) {
      case "Strike of the Giants: Cloud Strike":
        // "you become invisible to it": applied to the target on a failed save, the effect scopes
        // the invisibility to you with AC5e (your attacks on it have Advantage, its attacks on
        // you Disadvantage), and AC5e's `once` ends it after your next attack against it. A
        // status on either creature would make the wrong one invisible to everyone. Ending it when
        // you attack another creature or cast a spell has no expiry in dnd5e, DAE or AC5e (they
        // key off the holder's own rolls), so the description leaves that to the player.
        results.push({
          name: "Cloud Cover: Invisible to target",
          activityMatch: this.strikeName,
          options: {
            // "until the start of your next turn"
            expiry: "sourceStart",
            description: "The striker is invisible to this creature until the start of the striker's next turn, or until immediately after the striker makes an attack roll or casts a spell.",
          },
          ac5eChanges: [
            // a grants flag is read on rolls against the holder: the roller (the striker) is `tokenId`
            DDBEnricherData.ChangeHelper.ac5eChange("once; effectOriginTokenId === tokenId", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
            DDBEnricherData.ChangeHelper.ac5eChange("opponentId === effectOriginTokenId", 20, "flags.automated-conditions-5e.attack.disadvantage"),
          ],
        });
        break;
      case "Strike of the Giants: Frost Strike":
        results.push({
          name: "Frost Struck: Speed Reduction",
          activityMatch: this.strikeName,
          changes: [
            DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 100),
          ],
          options: {
            expiry: "sourceStart",
          },
        });
        break;
      case "Strike of the Giants: Storm Strike":
        results.push({
          name: "Storm Struck: Disadvantage on attack rolls",
          activityMatch: this.strikeName,
          changes: [
            DDBEnricherData.ChangeHelper.ruleDisadvantageChange("attack"),
          ],
          options: {
            expiry: "sourceStart",
          },
        });
        break;
      // no default
    }

    return results;
  }

}
