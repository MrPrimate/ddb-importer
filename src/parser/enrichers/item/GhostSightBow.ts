import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import { itemActivityId, itemFeature, itemProperty } from "./_ItemActivities";
import { activityDuration, attackPatch, rangePatch } from "../data/ActivityShapes";

/**
 * Ghost Sight Bow (Monsters of Drakkenheim): +2 (DDB's). Attuned, the bow makes its own spectral
 * arrows dealing Force damage: Spectral Shot, an attack shown only while attuned that selects no
 * ammunition. The bow's own attack is a plain Piercing longbow shot with ordinary arrows, which is
 * all an unattuned wielder gets (DDB's Force base type is put back to Piercing). A Bonus Action, only if
 * you haven't moved this turn, lets you see into the Ethereal Plane and see invisible creatures and
 * objects until the end of your turn, and see through walls and objects within 60 feet; your
 * arrows pass through solid objects and can target creatures within 60 feet behind Total Cover, and
 * your Speed becomes 0 until the end of the turn. The effect sets the Speed to 0 and adds
 * See Invisibility (the walls and cover are by hand).
 */
export default class GhostSightBow extends DDBEnricherData {

  static SIGHT = "Ghost Sight";

  static SHOT = "Spectral Shot";

  get magicBonus(): number {
    const modifier = ((this.ddbParser as DDBItem | undefined)?.ddbDefinition?.grantedModifiers ?? [])
      .find((mod) => mod.type === "bonus" && mod.subType === "magic");
    return Number(modifier?.value ?? 0) || 0;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const damage = (this.ddbParser as DDBItem | undefined)?.ddbDefinition?.damage;
    // a non-base part gets neither the ability modifier nor the magic bonus from dnd5e
    const bonus = this.magicBonus ? `@mod + ${this.magicBonus}` : "@mod";
    const sight = itemFeature(GhostSightBow.SIGHT, {
      activationType: "bonus",
      condition: "Only if you haven't moved during your turn; until the end of your turn",
      duration: activityDuration({ units: "turn", special: "Until the end of your turn" }),
      effects: true,
    });
    // midi runs an item's other activity on every attack hit, which would put the wielder's
    // Ghost Sight on the creature shot
    foundry.utils.setProperty(sight, "overrides.midiOtherActivityCompatible", false);
    return [
      itemProperty(GhostSightBow.SHOT, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: damage?.diceCount ?? 1, denomination: damage?.diceValue ?? 8, bonus, types: ["force"] })],
        activationType: "action",
        condition: "The bow creates its own spectral arrow, which deals Force damage and disappears when it hits or misses",
        noeffect: true,
        // the bow's normal and long range, which an overridden activity range would hide; attacks
        // are not hidden while unattuned by default, so the spectral arrow asks for it
        requireMagic: true,
        data: {
          attack: attackPatch({ ability: "", type: "ranged", classification: "weapon" }),
          range: rangePatch({ override: false }),
        } as Partial<I5eActivity>,
      }),
      sight,
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.damage.base.types", ["piercing"]);
        // dnd5e preselects the first ammunition unless the activity remembers a choice; the
        // spectral arrow needs none
        foundry.utils.setProperty(enricher.data, `flags.dnd5e.last.${itemActivityId(GhostSightBow.SHOT)}.ammunition`, "");
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: GhostSightBow.SIGHT,
        activityMatch: GhostSightBow.SIGHT,
        changes: [helper.movementMultiplierChange("0", 90)],
        tokenChanges: helper.detectionModeChanges("seeInvisibility", 1000),
        options: {
          transfer: false,
          // a counted 6 seconds would outlast this turn's end, which comes before the round advances
          expiry: "turnEnd",
          durationSeconds: null,
          description: "Until the end of your turn you see into the Ethereal Plane and see invisible creatures and objects, and see through walls and solid objects within 60 feet. Your arrows pass through solid objects and can target creatures within 60 feet even behind Total Cover. Your Speed is 0.",
        },
      },
    ];
  }

}
