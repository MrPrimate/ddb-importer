import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Helm of Patron Saints, a Relic of Saint Vitruvio (Dungeons of Drakkenheim): +2 to spell attacks
 * and spell save DCs (DDB's), and the wearer sees invisible creatures and objects within 60 feet,
 * a token detection mode rather than DDB's 60-foot utility. The relics' heal for a bearer of three
 * is left to the description.
 */
export default class HelmOfPatronSaints extends DDBEnricherData {

  // the relics' heal for a bearer of three is left to the description
  override get noDescriptionSpells(): boolean {
    return true;
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Helm of Patron Saints: See Invisibility",
        tokenChanges: DDBEnricherData.ChangeHelper.detectionModeChanges("seeInvisibility", 60),
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "You can see invisible creatures and objects within 60 feet of you.",
        },
      },
    ];
  }

}
