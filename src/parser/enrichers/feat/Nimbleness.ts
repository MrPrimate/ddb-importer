import DDBEnricherData from "../data/DDBEnricherData";

/**
 * LotR Nimbleness: +1 AC, lost while incapacitated or wielding a shield. DDB's AC modifier carries
 * that as a restriction and emits nothing. An effect-level condition, checked against the actor's
 * roll data during data prep, suppresses the bonus while incapacitated. The shield cannot be tested
 * that way: roll data carries no equipped shield, and `attributes.ac.shield` is only worked out after
 * effects apply, so it still reads 0. Disabling the effect with a shield is left to the player.
 */
export default class Nimbleness extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Nimbleness",
        options: {
          transfer: true,
          description: "+1 AC while you are not incapacitated. Disable this effect while you wield a shield.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.signedAddChange("1", 20, "system.attributes.ac.bonus"),
        ],
        data: {
          system: {
            conditions: DDBEnricherData.ChangeHelper.conditions(DDBEnricherData.ChangeHelper.notStatusFilter("incapacitated")),
          },
        },
      },
    ];
  }

}
