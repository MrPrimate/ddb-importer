import { DICTIONARY } from "../../../config/_module";
import utils from "../../../lib/Utils";
import DDBEnricherData from "../data/DDBEnricherData";
import { riders } from "../data/SelfEnchant";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { activityCheck, durationPatch, enchantRestrictions, instantDuration, selfEnchant } from "../data/ActivityShapes";

interface IArtisanToolForm {
  name: string;
  baseTool: string;
  ability: string;
}

/**
 * Manifold Tool (Eberron: Forge of the Artificer): a basic tool that an action turns into any
 * artisan's tool, with which you are proficient in every form. DDB ships it as a wondrous item, so
 * it is stubbed as an artisan's tool (proficient, as the official item is) with a tool check, and a
 * Transform self-enchantment with one profile per artisan's tool, setting the base tool and its
 * check ability. dnd5e rolls a tool check with the actor's own proficiency in that tool, not the
 * item's, so each profile also has a rider effect giving the actor proficiency with its tool while
 * that form is active: it applies only while the item is equipped, and covers any other set of that
 * tool too. The rider makes the applied form an effect with dependents, which dnd5e will not delete
 * without a GM connected, so changing or reverting the form needs one. The All-Purpose Tool builds on it.
 */
export default class ManifoldTool extends DDBEnricherData {

  static TRANSFORM = "Transform";

  /** Every artisan's tool with a dnd5e base tool, and its check ability under the item's ruleset. */
  get forms(): IArtisanToolForm[] {
    return DICTIONARY.actor.proficiencies
      .filter((tool) => tool.type === "Tool" && tool.toolType === "art" && tool.baseTool)
      .map((tool) => ({
        name: tool.name,
        baseTool: tool.baseTool as string,
        ability: utils.getToolAbility(tool, { is2014: this.is2014 }),
      }));
  }

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "tool",
      parsingType: "tool",
      systemType: { value: "art", baseItem: "" },
    };
  }

  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      data: {
        duration: instantDuration(),
        // an ability here would beat the tool's own, which each form sets; untransformed it has no check
        check: activityCheck(),
      } as Partial<I5eActivity>,
    };
  }

  get transform(): IDDBAdditionalActivity {
    return itemActivity(ManifoldTool.TRANSFORM, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
      noeffect: false,
      activationType: "action",
      // the 2024 Manifold Tool's action is a Magic action, which dnd5e has no activation type for
      activationCondition: `${this.is2014 ? "Touch" : "A Magic action: touch"} the tool: it becomes the artisan's tool you pick, and you are proficient with it whatever form it takes. Pick another tool to change it again, or its current one to revert it`,
      data: {
        enchant: selfEnchant(),
        restrictions: enchantRestrictions({ type: "tool", allowMagical: true }),
        // an applied effect with no expiry inherits the activity's duration; the form is open-ended
        duration: durationPatch({ units: "spec", value: "", special: "Until you transform it again" }),
      },
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [this.transform];
  }

  /** The fixed id of the rider effect giving proficiency with a form's tool. */
  static proficiencyId(baseTool: string): string {
    return utils.namedIDStub(baseTool, { prefix: "toolProf" });
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const activity = `system.activities.${itemActivityId(ManifoldTool.TRANSFORM)}`;
    return this.forms.flatMap((form): IDDBEffectHint[] => {
      const proficiencyId = ManifoldTool.proficiencyId(form.baseTool);
      return [
        {
          type: "enchant",
          name: `${ManifoldTool.TRANSFORM}: ${form.name}`,
          activityMatch: ManifoldTool.TRANSFORM,
          changes: [
            helper.overrideChange(`{} (${form.name})`, 20, "name"),
            helper.overrideChange("Change Tool", 20, `${activity}.name`),
            helper.overrideChange(form.baseTool, 20, "system.type.baseItem"),
            helper.overrideChange(form.ability, 20, "system.ability"),
          ],
          options: {
            showIcon: 2,
            durationSeconds: null,
            expiry: null,
            description: `The tool is in the form of ${form.name.toLowerCase()}, and you are proficient with it. Use the activity again to pick another tool.`,
          },
          // a fixed id keeps an enchantment applied before a re-import linked to the re-imported profile
          data: {
            _id: utils.namedIDStub(form.baseTool, { prefix: "toolForm" }),
            flags: { ddbimporter: riders({ effects: [proficiencyId] }) },
          },
        },
        {
          name: `${form.name} Proficiency`,
          changes: [helper.upgradeChange("1", 20, `system.tools.${form.baseTool}.value`)],
          options: {
            transfer: true,
            durationSeconds: null,
            expiry: null,
            description: `You are proficient with the tool in its form of ${form.name.toLowerCase()}.`,
          },
          data: { _id: proficiencyId },
        },
      ];
    });
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: { proficient: 1 },
      },
    };
  }

}
