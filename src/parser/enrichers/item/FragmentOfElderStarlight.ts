import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemHeal } from "./_ItemActivities";
import { activityRange, activityTemplate, damagePatch, instantDuration, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Fragment of Elder Starlight (The Griffon's Saddlebag: Book One): a crystal shedding sunlight, Bright
 * Light in 20 feet and Dim Light 20 feet beyond (a token light effect), which a Bonus Action and a touch
 * shrink, grow or snuff out (Control the Light). Once per dawn (DDB's use), held, a command word and a
 * Magic action release a wave of light over a 60-foot Emanation: Undead and Fiends make a DC 16
 * Constitution save, taking 8d6 Radiant damage and Blinded until the end of your next turn on a
 * failure, half damage only on a success (Starlight Wave), and allies of your choice that are living
 * creatures regain 4d6 Hit Points (Starlight Wave: Healing, part of the same use). The crystal then
 * dims to 10 and 20 feet (by hand).
 */
export default class FragmentOfElderStarlight extends DDBEnricherData {

  static WAVE = "Starlight Wave";

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: FragmentOfElderStarlight.WAVE,
      activationType: "action",
      activationCondition: "Hold the crystal and use the command word: each creature not behind Total Cover in the area is washed in light. Only Undead and Fiends make the save; afterwards the crystal's light dims to 10 and 20 feet until the next dawn",
      overrideActivation: true,
      data: {
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "enemy",
          count: "",
          choice: false,
          special: "Undead and Fiends in the area",
          template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "60", units: "ft" }),
          override: true,
        }),
        damage: damagePatch({ onSave: "half" }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal(`${FragmentOfElderStarlight.WAVE}: Healing`, DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["healing"] }), {
        condition: "Part of the Starlight Wave: allies of your choice in the area regain Hit Points, provided they are living creatures",
        template: activityTemplate({ count: "1", type: "radius", size: "60" }) as I5eActivityTarget["template"],
        range: selfRange(),
      }),
      itemFeature("Control the Light", {
        activationType: "bonus",
        condition: "Touch the crystal: reduce or enlarge its light's area, out to its maximum, or snuff it out",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Fragment of Elder Starlight: Blinded",
        activityMatch: FragmentOfElderStarlight.WAVE,
        statuses: ["Blinded"],
        options: { transfer: false, expiry: "sourceEnd", description: "Blinded until the end of the crystal holder's next turn." },
      },
      {
        name: "Fragment of Elder Starlight: Light",
        options: { transfer: true, durationSeconds: null, expiry: null, description: "The crystal sheds sunlight: Bright Light in a 20-foot radius and Dim Light for an additional 20 feet (10 and 10 once dimmed)." },
        tokenChanges: [
          helper.upgradeChange(20, 20, "token.light.bright"),
          helper.upgradeChange(40, 20, "token.light.dim"),
        ],
      },
    ];
  }

}
