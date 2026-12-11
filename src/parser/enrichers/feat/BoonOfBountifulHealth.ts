import DDBEnricherData from "../data/DDBEnricherData";
import { activityConsumption, hitDiceTarget, rangePatch, specialActivation, targetPatch } from "../data/ActivityShapes";

/**
 * Heroes of Faerûn Boon of Bountiful Health. Augmented Health adds 5 to Temporary Hit Points you
 * gain: dnd5e keeps the higher of two Temporary Hit Point grants rather than adding them, so the
 * official item's separate +5 heal never raises a grant; a transfer damage modification on
 * `temphp` adds the 5 to each grant applied to you through dnd5e's damage application (a heal
 * card's tray) instead; writing Temporary Hit Points on the sheet skips it. Superior Recuperation
 * takes the highest number for each Hit Point Die you spend: one heal per Hit Die size, spending
 * one die and scaling with each extra, healing the die's maximum plus your Constitution modifier
 * per die. A character import offers its own classes' Hit Die sizes; a munch offers d6 to d12.
 */
export default class BoonOfBountifulHealth extends DDBEnricherData {

  get hitDieSizes(): number[] {
    const classes = this.ddbParser.isMuncher
      ? undefined
      : this.ddbParser.ddbCharacter?.source?.ddb?.character.classes;
    const sizes = classes ? classes.map((klass) => klass.definition.hitDice) : [6, 8, 10, 12];
    return [...new Set(sizes)].sort((a, b) => b - a);
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Augmented Health",
        options: {
          transfer: true,
          description: "When you gain Temporary Hit Points, you gain 5 more.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("5", 20, "system.traits.dm.amount.temphp"),
        ],
      },
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.hitDieSizes.map((die) => ({
      init: { name: `Superior Recuperation (d${die})`, type: DDBEnricherData.ACTIVITY_TYPES.HEAL },
      build: {
        generateActivation: true,
        generateTarget: true,
        generateRange: true,
        generateHealing: true,
        generateConsumption: true,
        activationOverride: specialActivation(`You spend d${die} Hit Point Dice to regain Hit Points`),
        targetOverride: targetPatch({ type: "self" }),
        rangeOverride: rangePatch({ units: "self" }),
        healingPart: DDBEnricherData.basicDamagePart({ customFormula: `@scaling * (${die} + @abilities.con.mod)`, types: ["healing"] }),
        consumptionOverride: activityConsumption({
          targets: [hitDiceTarget(`d${die}`, "1", { scalingMode: "amount", scalingFormula: "1" })],
          scaling: true,
          spellSlot: false,
        }),
      },
    }));
  }

}
