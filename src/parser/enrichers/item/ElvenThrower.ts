import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Elven Thrower (Bigby Presents: Glory of the Giants): a +3 spear (DDB's) with the thrown property
 * (20/60 feet) that flies back to your hand after the attack (returning added). A hit with a
 * ranged attack deals an extra 1d8, or 2d8 against a Giant: DDB's two restricted attacks, renamed
 * for when to use them, made ranged, with the spear's own damage and its damage type.
 */
export default class ElvenThrower extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as {
          properties?: string[];
          damage?: { base?: { types?: string[] } };
          activities?: Record<string, I5eActivity>;
        };
        system.properties = [...new Set([...(system.properties ?? []), "ret"])];
        const types = system.damage?.base?.types ?? ["piercing"];
        for (const activity of Object.values(system.activities ?? {})) {
          if (!activity.name?.startsWith("Restriction: On hit with a ranged attack")) continue;
          const giant = activity.name.endsWith("against Giants");
          activity.name = giant ? "Thrown at a Giant" : "Thrown";
          activity.activation = {
            type: "action",
            value: 1,
            condition: giant ? "A ranged attack against a Giant" : "A ranged attack against a creature other than a Giant",
            override: true,
          } as I5eActivity["activation"];
          foundry.utils.setProperty(activity, "attack.type.value", "ranged");
          foundry.utils.setProperty(activity, "damage.includeBase", true);
          // the extra dice are the attuned spear's magic; the parser's attacks are not gated by default
          foundry.utils.setProperty(activity, "visibility.requireMagic", true);
          for (const part of (foundry.utils.getProperty(activity, "damage.parts") ?? []) as Partial<I5eDamagePart>[]) {
            if (!part.types?.length) part.types = [...types];
          }
        }
      },
    };
  }

}
