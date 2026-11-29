import _DragonMask from "./_DragonMask";

/** Blue Dragon Mask: the shared dragon mask uses and Lingering Shock (no reactions after lightning damage). */
export default class BlueDragonMask extends _DragonMask {
  legendaryResistances = 1;

  properties: _DragonMask["properties"] = ["lingeringShock"];
}
