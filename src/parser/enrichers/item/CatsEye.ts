import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Cat's Eye (Obojima: Tales from the Tall Grass): for 1 hour the drinker gains darkvision out to 60
 * feet, or 30 feet more on darkvision it already has. DDB's two modifiers stack to 60 feet whatever
 * the drinker had, so the drink offers the two cases as effects to pick from on the card.
 */
export default class CatsEye extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      // one case applies: midi would apply both linked effects without the choice
      data: { midiProperties: { chooseEffects: true } } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const options = (description: string) => ({ transfer: false, durationSeconds: 3600, description });
    return [
      {
        name: "Cat's Eye",
        changes: [helper.upgradeChange("60", 20, "system.attributes.senses.ranges.darkvision")],
        options: options("For 1 hour, darkvision out to a range of 60 feet. Apply this to a creature without darkvision."),
      },
      {
        name: "Cat's Eye (Existing Darkvision)",
        changes: [helper.addChange("30", 20, "system.attributes.senses.ranges.darkvision")],
        options: options("For 1 hour, the range of your darkvision increases by 30 feet. Apply this to a creature that already has darkvision."),
      },
    ];
  }

}
