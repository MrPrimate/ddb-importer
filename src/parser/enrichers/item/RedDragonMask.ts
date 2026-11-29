import _DragonMask from "./_DragonMask";

/** Red Dragon Mask: the shared dragon mask uses and Dragon Fire (1d6 fire each turn while burning). */
export default class RedDragonMask extends _DragonMask {
  legendaryResistances = 1;

  properties: _DragonMask["properties"] = ["dragonFire"];
}
