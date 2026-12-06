import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemFeature, itemProperty, objectFormTransform, weaponRange } from "./_ItemActivities";

/**
 * Hadiya's Handy Quill (The Griffon's Saddlebag: Book Two): a returning magic dart. Once a dawn
 * (DDB's use), a ranged attack can splatter ink: on a hit the target is Blinded until the end of its
 * next turn (an action clears it). A bonus action picks the ink's color; another turns the dart into
 * a feather tattoo or back (a self-enchant to the tattoo form, which can't attack).
 */
export default class HadiyasHandyQuill extends DDBEnricherData {

  get tattoo(): ReturnType<typeof objectFormTransform> {
    return objectFormTransform({
      form: "Tattoo",
      activationType: "bonus",
      condition: "Speak the third command word: the dart vanishes and reappears as a feather-like tattoo on your body (you choose the design and placement); speak it again to make it reappear as a dart in a free hand or at your feet",
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Ink Splatter", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        condition: "Speak the first command word as part of a ranged attack with the dart: if it hits, the target is Blinded until the end of its next turn. A creature can use its action to clear the ink from itself or a creature within its reach",
        charges: "1",
        range: weaponRange(this),
      }),
      itemFeature("Change Ink Color", {
        activationType: "bonus",
        condition: "Speak the second command word: the quill's ink takes the color you choose (it makes its own ink unless you give it another)",
      }),
      this.tattoo.activity,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ink Splatter: Blinded",
        activityMatch: "Ink Splatter",
        statuses: ["Blinded"],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "targetEnd",
          description: "Blinded by ink until the end of your next turn. A creature can use its action to clear the ink away.",
        },
      },
      this.tattoo.effect,
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const document = enricher.data;
        if (document.type !== "weapon") return;
        document.system.properties = utils.addToProperties(document.system.properties, "ret");
      },
    };
  }

}
