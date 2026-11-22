import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Heroes of Faerun Zhentarim Ruffian. Family First: with Heroic Inspiration when you roll
 * Initiative you can expend it for Advantage on that roll; with AC5e that is an Initiative opt-in
 * that spends the Inspiration (AC5e's usesCount gates it on having some). Your allies' Advantage,
 * and Exploit Opening's twice-rolled Opportunity Attack damage, stay with the player.
 */
export default class ZhentarimRuffian extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Family First",
        ac5eOnly: true,
        ac5eChanges: [
          // AC5e reads "allies" or "enemies" anywhere in a value, the description included, as its
          // disposition filter and then hides the opt-in, so the wording avoids both words
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; usesCount=inspiration; name=Family First; description=Expend Heroic Inspiration for Advantage on this Initiative roll (your party gains it too)",
            20,
            "flags.automated-conditions-5e.initiative.advantage",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "If you have Heroic Inspiration when you roll Initiative, you can expend it to give yourself and your allies Advantage on that Initiative roll.",
        },
      },
    ];
  }

}
