import DDBEnricherData from "../../data/DDBEnricherData";

export default class EldritchHeads extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  // DDB's "Eldritch Heads" action routes here too and merges into the feature with its effects, so
  // the automation is built on the feature alone
  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Eldritch Heads (Automation)",
        ac5eOnly: true,
        options: {
          transfer: true,
          description: "Optional once per turn extra damage on an attack hit, expending one eldritch head from this feature's uses.",
        },
        ac5eChanges: [
          // the opt-in spends this feature's uses by its identifier; `origin` would hide it, because
          // importer transfer effects have no origin
          DDBEnricherData.ChangeHelper.ac5eChange(
            `bonus=(1 + @prof)[psychic]; usesCount=Item.${DDBEnricherData.ChangeHelper.SELF_IDENTIFIER}; oncePerTurn; optin; hasAttack`,
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
      },
    ];
  }

}
