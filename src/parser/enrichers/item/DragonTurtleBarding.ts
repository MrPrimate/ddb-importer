import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Dragon Turtle Barding (The Griffon's Saddlebag: Book Two): barding that grows over a mount in 1
 * hour, giving it +1 AC, air and water breathing, and a swimming speed equal to its walking or flying
 * speed, whichever is higher. DDB types it as medium armor with no armor class, which would replace a
 * mount's natural armor with 0 + Dex, so it becomes a trinket whose bonus adds to the mount's AC.
 */
export default class DragonTurtleBarding extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const prefix = DDBEnricherData.AutoEffects.effectModules().daeInstalled ? "##" : "@";
    const speed = (mode: string) => `${prefix}attributes.movement.speeds.${mode}`;
    return [
      {
        name: "Dragon Turtle Barding: Shell",
        changes: [
          helper.unsignedAddChange("1", 20, "system.attributes.ac.bonus"),
          helper.upgradeChange(`max(${speed("walk")}, ${speed("fly")})`, 5, "system.attributes.movement.speeds.swim"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "The creature gains +1 AC, can breathe air and water, and has a swimming speed equal to its walking or flying speed, whichever is higher.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.type.value", "trinket");
        foundry.utils.setProperty(enricher.data, "system.armor.value", null);
      },
    };
  }

}
