import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Dr Dhrolin's Crocodile Wrangler. The Animal Handling advantage comes from DDB. With AC5e a beast
 * has Disadvantage on its save against your Grapple: a "grants" flag on you reaches the save your
 * Grapple activity forces, and the beast is the rolling actor there. "Crikey!" (a grappled beast
 * cannot target you) has no dnd5e or AC5e form and stays description.
 */
export default class CrocodileWrangler extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "What a Beauty!: Grappled Beasts",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "rollingActor.creatureType.includes('beast') && activity.name.toLowerCase().includes('grapple')",
            20,
            "flags.automated-conditions-5e.grants.save.disadvantage",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Beasts you attempt to Grapple have Disadvantage on the saving throw to resist it.",
        },
      },
    ];
  }

}
