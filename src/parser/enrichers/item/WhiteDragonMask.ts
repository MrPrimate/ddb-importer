import _DragonMask from "./_DragonMask";

/** White Dragon Mask: the shared dragon mask uses and Winter's Fury (an extra 1d8 cold on melee attacks while at half Hit Points or fewer). */
export default class WhiteDragonMask extends _DragonMask {
  legendaryResistances = 1;

  properties: _DragonMask["properties"] = ["wintersFury"];
}
