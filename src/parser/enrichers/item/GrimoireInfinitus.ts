import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage } from "./_ItemActivities";

/**
 * Grimoire Infinitus, a Vestige of Divergence (Explorer's Guide to Wildemount). DDB's modifiers give
 * the awakened and exalted records Advantage on saves against spells and magical effects (midi magic
 * resistance, AC5e); the unsuffixed record carries the exalted text but no such modifier, so it gets
 * the same effect. The extra prepared spells and the second Arcane Recovery have no dnd5e field.
 */
export default class GrimoireInfinitus extends DDBEnricherData {

  get isRoot(): boolean {
    const name = this.ddbParser?.originalName ?? this.name;
    return artifactStage(name) === 2 && !(/\(Exalted\)\s*$/i).test(name);
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isRoot) return [];
    return [
      {
        name: "Grimoire Infinitus",
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.magicResistance.all"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("isSpell || isMagical", 20, "flags.automated-conditions-5e.save.advantage"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "While you carry the spellbook, you have Advantage on saving throws against spells and magical effects.",
        },
      },
    ];
  }

}
