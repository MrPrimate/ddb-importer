import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import { itemCast, itemCastSpellName, itemProperty, setItemCastDetails, setItemCastSpellSlot, shippedItemSpellNames } from "./_ItemActivities";
import { actionActivation, activityActivation, activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Tome of Living Memories (one record per rarity; the plain record repeats the uncommon text).
 * Knowledge from Beyond: a minute's DC 10 Intelligence check grants proficiency in Arcana, History,
 * Nature and Religion for 10 minutes, and a failure deals psychic damage equal to your level. Shrouded
 * Spells: 10 minutes spent attempting a cast that succeeds only on an Intelligence check against
 * 10 + the spell's level. Knowing Tome (a wizard attuned, using it as a spellbook): comprehend
 * languages and detect thoughts are cast as if prepared, spending the wizard's own slots, and
 * guidance is a known cantrip. Attunement is optional, so only those three casts need it (and wizard levels). DDB's
 * item spells for the very rare tome are the Shrouded Spells and guidance only, which stops the
 * description parse, so the two prepared spells are cast here when DDB ships neither, and its
 * shipped DC 10 (the casting check's base) is no save DC of the spells.
 */
export default class TomeOfLivingMemories extends DDBEnricherData {

  static PREPARED: Record<string, number> = { "Comprehend Languages": 1, "Detect Thoughts": 2 };

  static KNOWING_TOME = ["Comprehend Languages", "Detect Thoughts", "Guidance"];

  static KNOWLEDGE = "Knowledge from Beyond";

  static KNOWLEDGE_SKILLS = ["arc", "his", "nat", "rel"];

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  // the parse's description utility is Knowledge from Beyond
  override get activity(): IDDBActivityData {
    return {
      name: TomeOfLivingMemories.KNOWLEDGE,
      primaryOnly: true,
      noConsumeTargets: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      activationType: "minute",
      activationValue: 1,
      activationCondition: "On a success, proficiency for 10 minutes; on a failure, use Knowledge from Beyond: Failure",
      data: {
        check: { ability: "int", associated: [], dc: { calculation: "", formula: "10" } },
        // the proficiency lasts 10 minutes
        duration: activityDuration({ units: "minute", value: "10" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const failure = itemProperty(`${TomeOfLivingMemories.KNOWLEDGE}: Failure`, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "@details.level", types: ["psychic"] })],
      condition: "When you fail the Knowledge from Beyond check",
      selfTarget: true,
      noeffect: true,
      data: { duration: instantDuration() },
    });
    const shipped = shippedItemSpellNames(this);
    if (shipped.length === 0) return [failure];
    return [
      failure,
      ...Object.keys(TomeOfLivingMemories.PREPARED)
        .filter((spell) => !shipped.includes(spell))
        .map((spell) => itemCast(spell)),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: `${TomeOfLivingMemories.KNOWLEDGE}: Proficiency`,
        activityMatch: TomeOfLivingMemories.KNOWLEDGE,
        changes: TomeOfLivingMemories.KNOWLEDGE_SKILLS.map((skill) =>
          DDBEnricherData.ChangeHelper.upgradeChange("1", 20, `system.skills.${skill}.value`),
        ),
        options: {
          transfer: false,
          durationSeconds: 600,
          description: "You are proficient in Arcana, History, Nature and Religion.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    // anyone can try a shrouded spell; attuning (a wizard) adds the Knowing Tome casts
    if ("attunement" in this.data.system) foundry.utils.setProperty(this.data, "system.attunement", "optional");
    const activities = Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {});
    const shrouded = activities
      .filter((activity) => activity.type === "cast")
      .map((activity) => itemCastSpellName(activity))
      .filter((spell) => !TomeOfLivingMemories.KNOWING_TOME.includes(spell));
    for (const activity of activities) {
      if (activity.type !== "cast") continue;
      const spell = itemCastSpellName(activity);
      if (shrouded.includes(spell)) {
        foundry.utils.setProperty(activity, "spell.challenge", { attack: null, save: null, override: false });
        // the tome waives only the material components
        foundry.utils.setProperty(activity, "spell.properties", ["material"]);
      } else if (TomeOfLivingMemories.KNOWING_TOME.includes(spell)) {
        // cast as the wizard's own spells: their Intelligence, DC and attack, components and all
        foundry.utils.setProperty(activity, "spell.ability", "int");
        foundry.utils.setProperty(activity, "spell.challenge", { attack: null, save: null, override: false });
        foundry.utils.setProperty(activity, "spell.properties", []);
        foundry.utils.setProperty(activity, "visibility.requireAttunement", true);
        foundry.utils.setProperty(activity, "visibility.identifier", "wizard");
        foundry.utils.setProperty(activity, "visibility.level", { min: 1, max: null });
      }
    }
    // the Rare and Very Rare records name who answers the tome's divinations
    const answers = (this.ddbParser as DDBItem | undefined)?.ddbDefinition?.description?.includes("Slkvol")
      ? ". The disembodied voice of Slkvol the broodmother answers"
      : "";
    setItemCastDetails(this.data, Object.fromEntries(shrouded.map((spell) => [spell, {
      activation: activityActivation({
        type: "minute",
        value: 10,
        condition: `Succeed on an Intelligence check (DC 10 + the spell's level); on a failure the spell is not cast and you take psychic damage equal to twice its level${answers}`,
      }),
    }])));
    // the three spells all take an action, so the override only adds the condition
    setItemCastDetails(this.data, Object.fromEntries(TomeOfLivingMemories.KNOWING_TOME.map((spell) => [spell, {
      activation: actionActivation("A wizard attuned to the tome, using it as a spellbook"),
    }])));
    setItemCastSpellSlot(this.data, TomeOfLivingMemories.PREPARED);
  }

}
