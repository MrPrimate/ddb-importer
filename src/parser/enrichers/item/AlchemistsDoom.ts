import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Alchemist's Doom (Strixhaven: A Curriculum of Chaos): alchemist's fire whose flames deal 2d6 fire
 * at the start of each of the target's turns. Thrown 20 feet as an improvised ranged attack, spending
 * the flask (as Alchemist's Fire); a hit applies Burning; the parser's turn-start Damage activity
 * listed the 2d6 twice, now once; a DC 10 Dexterity check as an action puts the flames out (midi
 * OverTime for both).
 */
export default class AlchemistsDoom extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  // primaryOnly keeps the throw's cost and attack off the parser's turn-start Damage activity
  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
      name: "Throw",
      primaryOnly: true,
      addItemConsume: true,
      targetType: "creatureOrObject",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: { value: "20", units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        attack: { ability: "dex", type: { value: "ranged", classification: "weapon" } },
        damage: { includeBase: false, parts: [] },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      spendOwnQuantity: true,
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          // the parser read a turn from "at the start of each of its turns"
          if (activity.type === "check") {
            activity.duration = { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"];
          }
          if (activity.type !== "damage") continue;
          // the text gives the 2d6 twice; the parse made a part of each
          if (activity.damage?.parts?.length) activity.damage.parts = activity.damage.parts.slice(0, 1);
          activity.activation = { type: "special", value: null, condition: "At the start of each of the burning target's turns", override: true } as I5eActivity["activation"];
          // the burning target, wherever it has moved, not the throw's 20 feet
          activity.range = { value: null, units: "spec", special: "The burning target", override: true } as I5eActivity["range"];
          foundry.utils.setProperty(activity, "target.affects.type", "creatureOrObject");
        }
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Alchemist's Doom: Burning",
      activityMatch: "Throw",
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "You are on fire, taking [[/damage 2d6 fire]] at the start of each of your turns. You can use an action to put out the flames with a [[/check dex 10]].",
      },
      // the turn-start damage and the action check to put it out, burning on even if the thrower is
      // incapacitated; no Burning status, whose 2024 rule is 1d4
      midiChanges: [
        DDBEnricherData.ChangeHelper.customChange(
          "turn=start,damageRoll=2d6,damageType=fire,label=Alchemist's Doom: Burning,actionSave=roll,rollType=check,saveAbility=dex,saveDC=10,allowIncapacitated=true,killAnim=true",
          20,
          "flags.midi-qol.OverTime",
        ),
      ],
    }];
  }

}
