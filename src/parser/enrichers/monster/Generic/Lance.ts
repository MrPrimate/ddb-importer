import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * A lance attacks "with disadvantage if (or against) a target within 5 ft." or "has disadvantage on
 * this attack roll if the target is within 5 feet". AC5e applies the disadvantage to this weapon's
 * attacks only, matched by its identifier.
 */
export default class Lance extends DDBEnricherData {

  get text(): string {
    return (this.ddbParser?.strippedHtml ?? "").replace(/\s+/g, " ");
  }

  get #closeDisadvantage(): boolean {
    return (/\bwith disadvantage (?:if the target is|against a target) within 5 (?:ft\.?|feet)/i).test(this.text)
      || (/\bdisadvantage on this attack roll if the target is within 5 (?:ft\.?|feet)/i).test(this.text);
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.#closeDisadvantage) return [];
    return [
      {
        options: {
          transfer: true,
          description: `Disadvantage on ${this.name} attacks against a target within 5 feet.`,
        },
        name: `${this.name}: Close Target`,
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            `${DDBEnricherData.ChangeHelper.ac5eSelfItemCondition()} && distance <= 5`,
            20,
            "flags.automated-conditions-5e.attack.disadvantage",
          ),
        ],
      },
    ];
  }

}
