import DDBEnricherData from "../data/DDBEnricherData";

/**
 * LotR Dwarf-Friend: Persuasion expertise comes from DDB. Persuasion advantage when dealing with
 * Dwarves is restricted on DDB and emits nothing, so with AC5e it is a Persuasion opt-in. The
 * Fellowship point reaction is DDB's description activity, kept as it is.
 */
export default class DwarfFriend extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    // the same-name DDB action merges into the feat and would build the transfer effect twice
    if (this.isAction) return [];
    return [
      {
        name: "Dwarf-Friend",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Dwarf-Friend: Dwarves; description=Advantage when persuading a Dwarf.; skill.per",
            20,
            "flags.automated-conditions-5e.check.advantage",
          ),
        ],
      },
    ];
  }

}
