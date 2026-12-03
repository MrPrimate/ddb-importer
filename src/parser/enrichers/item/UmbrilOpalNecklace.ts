import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Umbril Opal Necklace (Tales from the Shadows): Charisma +2 (DDB's modifier) and Advantage on saves
 * against being Charmed, which AC5e grants on the initial save from the effects the triggering
 * activity applies (as Fey Ancestry).
 */
export default class UmbrilOpalNecklace extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    // an effects-only enricher skips the factory's attunement visibility on the parsed utility
    return { data: { visibility: { requireMagic: true } } };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Umbril Opal Necklace: Charm Ward",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("riderStatuses.charmed", 20, "flags.automated-conditions-5e.save.advantage"),
        ],
        options: {
          transfer: true,
          description: "Advantage on saving throws against being Charmed. Automated for the initial save only.",
        },
      },
    ];
  }

}
