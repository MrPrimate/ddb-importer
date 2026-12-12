import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch, descriptionPatch, durationPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class Earthquake extends DDBEnricherData {
  override get override(): IDDBOverrideData {
    return {
      data: {
        target: targetPatch({
          type: "space",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "circle", size: "100", units: "ft" }),
        }),
      },
    };
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        img: "icons/magic/sonic/explosion-shock-sound-wave.webp",
        target: targetPatch({
          type: "space",
          count: "1",
          template: templatePatch({ count: "1", type: "circle", size: "100", units: "ft" }),
          prompt: true,
          override: true,
        }),
        damage: damagePatch({ parts: [] }),
        behaviors: [
          DDBEnricherData.BehaviorHelper.difficultTerrain({ types: ["rocks"] }),
        ],
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        activitiesMatch: ["Cast", "Damage from Collapsed Structure"],
        name: "Earthquake: Prone",
        statuses: ["Prone"],
        // Prone lasts until the creature stands, not for the spell's minute
        options: { durationSeconds: null },
      },
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          id: "ddbEarthquakePla",
          noSpellslot: true,
          name: "Place Fissure Templates (End of Turn)",
          data: {
            duration: durationPatch({ units: "inst", concentration: false, override: true }),
            img: "icons/magic/earth/lava-stone-fire-eye.webp",
            description: descriptionPatch({
              chatFlavor:
                "Place [[1d6]] Fissure ([[10 * 1d10]] Feet deep) fissure templates, creatures who fail save fall in.",
            }),
            target: targetPatch({
              type: "space",
              count: "6",
              choice: false,
              template: templatePatch({ count: "6", contiguous: false, type: "line", size: "200", units: "ft" }),
              prompt: true,
              override: true,
            }),
          },
        },
      },
      {
        duplicate: true,
        overrides: {
          id: "ddbEarthquakeCol",
          noSpellslot: true,
          name: "Damage from Collapsed Structure",
          data: {
            duration: durationPatch({ units: "inst", concentration: false, override: true }),
            img: "icons/environment/settlement/building-rubble.webp",
            save: activitySave({
              ability: ["dex"],
              calculation: "spellcasting",
            }),
            damage: damagePatch({
              parts: [
                DDBEnricherData.basicDamagePart({
                  number: this.is2014 ? 5 : 12,
                  denomination: 6,
                  type: "bludgeoning",
                }),
              ],
            }),
          },
        },
      },
      {
        duplicate: true,
        overrides: {
          id: "ddbEarthquakeEsc",
          noSpellslot: true,
          name: "Escape from Collapsed Building",
          data: {
            duration: durationPatch({ units: "inst", concentration: false, override: true }),
            img: "icons/environment/traps/net.webp",
            save: activitySave({
              ability: ["ath"],
              dc: "20",
            }),
          },
        },
      },
    ];
  }
}
