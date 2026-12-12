import DDBEnricherData from "../data/DDBEnricherData";
import { attackPatch, damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Arcane Propulsion Arm: the attuned prosthetic is a magic melee weapon you are proficient with,
 * 1d8 force on a hit, with the thrown property (20/60 feet); thrown, it flies at the target and
 * returns. DDB records it as a wondrous item, so it is stubbed as a weapon (the Battlechef's
 * Saucepan and Korolnor Scepter precedent): a simple melee weapon with no SRD base, since none deals
 * 1d8 force, carrying the thrown, returning and magical properties, the 20/60 range and forced
 * proficiency. dnd5e then offers the melee and thrown modes on its one attack, gives AC5e the long
 * range, and applies bonuses keyed to thrown weapon attacks. Removing the arm is narrative.
 */
export default class ArcanePropulsionArm extends DDBEnricherData {

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "weapon",
      parsingType: "weapon",
      systemType: { value: "simpleM", baseItem: "" },
    };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      noTemplate: true,
      allowCritical: true,
      data: {
        attack: attackPatch({ ability: "", type: "melee", classification: "weapon" }),
        damage: damagePatch({ includeBase: true, parts: [] }),
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const document = enricher.data;
        if (document.type !== "weapon") return;
        const system = document.system as unknown as Record<string, any>;
        system.proficient = 1;
        // a weapon's damage is base and versatile; the wondrous parse leaves an equipment "parts" list
        const noScaling = { mode: "", number: null, formula: "" };
        system.damage = {
          base: { ...DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["force"] }), scaling: noScaling },
          versatile: { ...DDBEnricherData.basicDamagePart({}), scaling: noScaling },
        };
        system.range = { ...(system.range ?? {}), value: 20, long: 60, reach: null, units: "ft" };
        system.properties = [...new Set([...(system.properties ?? []), "thr", "ret", "mgc"])];
      },
    };
  }

}
