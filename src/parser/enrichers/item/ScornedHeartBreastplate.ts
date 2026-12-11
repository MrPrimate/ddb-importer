import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setItemCastDetails } from "./_ItemActivities";
import { permanentDuration, reactionActivation } from "../data/ActivityShapes";

/**
 * Scorned Heart Breastplate (The Griffon's Saddlebag: Book Two): +1 AC for every two allies within 10
 * feet of you, up to +2 (two disabled effects to enable as allies gather). Your reaction casts hellish
 * rebuke (DC 15) at 3rd level, once per dawn (DDB's item use). Attuning curses you until remove curse,
 * even with the armor off: Disadvantage on saves against being charmed and on Charisma checks to
 * interact with creatures you find attractive (Curse, applied to you; AC5e opt-ins, by hand without).
 * DDB's bare reaction utility is replaced.
 */
export default class ScornedHeartBreastplate extends DDBEnricherData {

  static CURSE = "Curse";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(ScornedHeartBreastplate.CURSE, {
        condition: "When you attune to the armor: the curse lasts until you are targeted by remove curse or similar magic, even if you remove the armor (delete the effect then)",
        duration: permanentDuration(),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const allies = (bonus: string, count: string): IDDBEffectHint => ({
      name: `Scorned Heart Breastplate: ${count} Allies`,
      changes: [helper.unsignedAddChange(bonus, 20, "system.attributes.ac.bonus")],
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: null,
        expiry: null,
        description: `+${bonus} AC while ${count} allies are within 10 feet of you. Enable the effect that matches the allies around you.`,
      },
    });
    // applied to the actor, so removing the armor or unattuning does not lift it
    const curse: IDDBEffectHint = {
      name: "Scorned Heart Breastplate: Curse",
      activityMatch: ScornedHeartBreastplate.CURSE,
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "You have Disadvantage on saving throws to resist becoming charmed, and on Charisma checks to interact with any creature you find attractive, until you are targeted by remove curse or similar magic.",
      },
    };
    return [
      allies("1", "two or three"),
      allies("2", "four or more"),
      {
        ...curse,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("optin; name=Scorned Heart; description=A save to resist becoming charmed", 20, "flags.automated-conditions-5e.save.disadvantage"),
          helper.ac5eChange("optin; ability.cha; name=Scorned Heart; description=A Charisma check to interact with a creature you find attractive", 20, "flags.automated-conditions-5e.check.disadvantage"),
        ],
      },
      { ...curse, ac5eNever: true },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Hellish Rebuke": {
        activation: reactionActivation(),
        dc: 15,
        level: 3,
      },
    });
  }

}
