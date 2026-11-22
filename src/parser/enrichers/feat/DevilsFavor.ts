import Generic from "./Generic";

/**
 * Infernal Dragoon's Devil's Favor (DDB's action). The action's text names the Devilish Aura's
 * Frightened, which the parser would build as a status effect linked to this activity; the feat's
 * Devilish Aura saves carry their own.
 */
export default class DevilsFavor extends Generic {

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

}
