import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Battle Frenzy: Advantage on all attack rolls while below 30 hit points, an attack rule gated on
 * the einherjar's own hit points, which attack roll data carries.
 */
export default class BattleFrenzy extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Battle Frenzy",
        options: { transfer: true, description: "Advantage on attack rolls while below 30 hit points." },
        changes: [DDBEnricherData.ChangeHelper.ruleAdvantageChange("attack", { conditions: [{ k: "attributes.hp.value", o: "lt", v: 30 }] })],
      },
    ];
  }

}
