import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Study and the special property spend from the same three-charge spellbook pool. Without a school
 * any spell in the book will do (Crystalline Chronicle).
 */
export function spellbookStudy(school = ""): IDDBAdditionalActivity {
  const spell = school ? `${(/^[aeiou]/i).test(school) ? "an" : "a"} ${school}` : "another";
  return itemActivity("Study", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
    activationType: "minute",
    activationValue: 1,
    addItemConsume: true,
    activationCondition: `Replace a prepared wizard spell with ${spell} spell in this book; select the spell manually`,
    targetType: "self",
  });
}
