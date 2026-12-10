import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemHeal, itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Medusan Signet (The Griffon's Saddlebag: Book Two): dropping to 0 hit points without dying turns
 * you to stone instead of falling prone (Stone Form, petrified): no death saves while petrified
 * (damage still adds failures) and critical hits against you become normal hits. You stay so until
 * you die, are targeted by greater restoration, or regain hit points, which also wakes you with
 * 2d6 + 3 temporary hit points for 1 minute (Stone's Protection). The ring crumbles after 3 uses: 3
 * uses that never return, deleted by hand once the third has woken you.
 */
export default class MedusanSignet extends DDBEnricherData {

  static STONE = "Stone Form";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(MedusanSignet.STONE, {
        condition: "You are reduced to 0 hit points but not killed outright while wearing the ring: you don't fall prone but are petrified",
        charges: "1",
        duration: { value: "", units: "spec", special: "Until you die, are targeted by greater restoration, or regain any hit points" },
        effects: true,
      }),
      itemHeal("Stone's Protection", DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, bonus: "3", types: ["temphp"] }), {
        condition: "You regain consciousness from the ring's stone form. After its third use, the ring then crumbles to dust (delete it)",
        selfTarget: true,
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Medusan Signet: Stone Form",
        activityMatch: MedusanSignet.STONE,
        statuses: ["Petrified"],
        // without midi or AC5e, the GM treats critical hits as normal hits
        midiChanges: [DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.grants.noCritical.all")],
        ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.noCritical")],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Turned to stone at 0 hit points: you don't make death saving throws at the start of your turns, though taking damage still adds failures, and critical hits against you become normal hits. When you regain any hit points you return to normal and use Stone's Protection; remove this effect then.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    // not destroyed on the last spend: the third Stone Form still needs Stone's Protection to wake you
    return itemUses(this, "3");
  }

}
