import DDBEnricherData from "../data/DDBEnricherData";

/**
 * DDB sends a utility. Each mishap is a Dexterity or Constitution save, so the cast is one save
 * offering both (the caster picks the mishap's) and one effect per mishap, applied from the card
 * on a failure, each lasting until the end of the target's next turn. The clap's Constitution save
 * is a concentration check and needs no effect.
 */
export default class Pratfall extends DDBEnricherData {

  static MISHAPS: { name: string; description: string }[] = [
    { name: "Oily Puddle", description: "Dexterity save failed: you can't take bonus actions on your next turn." },
    { name: "Sneeze", description: "Constitution save failed: Disadvantage on your first attack roll on your next turn." },
    { name: "Strobing Lights", description: "Constitution save failed: your passive Perception is halved until the end of your next turn." },
    { name: "Tugged Trousers", description: "Dexterity save failed: until the end of your next turn, Disadvantage on your next attack roll with a two-handed weapon, or you lose your shield's bonus to AC." },
  ];

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        save: { ability: ["dex", "con"], dc: { calculation: "spellcasting", formula: "" } },
        target: {
          override: true,
          prompt: false,
          affects: { count: "1", type: "creature", choice: false, special: "Not already affected by a pratfall" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return Pratfall.MISHAPS.map((mishap) => {
      const hint: IDDBEffectHint = {
        name: `Pratfall: ${mishap.name}`,
        activityMatch: "Cast",
        options: {
          expiry: "targetEnd",
          description: mishap.description,
        },
      };
      return hint;
    }).flatMap((hint) => {
      if (hint.name !== "Pratfall: Sneeze") return [hint];
      // only the first attack has Disadvantage: AC5e's once deletes the effect when used, and
      // without AC5e the native mode lasts until DAE's 1Attack or the effect is removed by hand
      return [
        {
          ...hint,
          ac5eOnly: true,
          ac5eChanges: [
            DDBEnricherData.ChangeHelper.ac5eChange("once; description=Sneezing", 20, "flags.automated-conditions-5e.attack.disadvantage"),
          ],
        },
        {
          ...hint,
          ac5eNever: true,
          options: { ...hint.options, description: `${hint.options?.description} Remove this effect after that attack.` },
          changes: [DDBEnricherData.ChangeHelper.disadvantageAttackChange()],
          daeSpecialDurations: ["1Attack"],
        },
      ];
    });
  }

}
