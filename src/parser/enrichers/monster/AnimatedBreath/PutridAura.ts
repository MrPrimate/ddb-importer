import DDBEnricherData from "../../data/DDBEnricherData";
import TurnStartAuraSave from "../Generic/TurnStartAuraSave";

/**
 * The aura's turn-start save poisons and deals nothing; the Acid damage is for a creature that
 * touches the animated breath or hits it with a melee attack (at any reach), a special roll of its own.
 */
export default class PutridAura extends TurnStartAuraSave {

  get touch(): I5eDamagePart | null {
    const types = DDBEnricherData.allDamageTypes().join("|");
    const match = this.traitText.match(
      new RegExp(`\\btouches the animated breath or hits it with a melee attack takes \\d+ \\((\\d+)d(\\d+)\\) (${types}) damage\\b`, "i"),
    );
    if (!match) return null;
    return DDBEnricherData.basicDamagePart({
      number: Number(match[1]), denomination: Number(match[2]), type: match[3].toLowerCase(), scalingMode: "none",
    });
  }

  override get activity(): IDDBActivityData {
    const base = super.activity;
    return this.touch ? { ...base, removeDamageParts: true } : base;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const touch = this.touch;
    const base = super.additionalActivities;
    if (!touch) return base;
    return [
      ...base,
      {
        init: { name: "Touch Damage", id: "ddbPutridTouch01", type: "damage" },
        build: {
          generateActivation: true,
          generateConsumption: false,
          generateDamage: true,
          generateTarget: true,
          generateRange: true,
          includeBaseDamage: false,
          damageParts: [touch],
          activationOverride: { type: "special", value: null, condition: "A creature touches the animated breath or hits it with a melee attack" },
          targetOverride: { affects: { type: "creature", count: "1", choice: false }, template: { type: "" } },
          rangeOverride: { units: "any" },
        },
        overrides: { noConsumeTargets: true, noeffect: true },
      },
    ];
  }

}
