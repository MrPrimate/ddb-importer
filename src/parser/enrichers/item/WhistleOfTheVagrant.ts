import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemFeature, removeItemCasts, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { actionActivation, activityRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Whistle of the Vagrant (The Crooked Moon Part One), a relic whose saving throw bonus and (from
 * Very Rare) Necrotic Resistance DDB's records carry.
 *
 * - Call the Dead, Sense the Undead and Undaunted (all): DDB's Gentle Repose cast on every body within
 *   30 feet, once per dusk; a Bonus Action sense; Advantage on saves against the Frightened
 *   condition, which AC5e gives against an activity applying it and offers on a save to end it
 *   (without AC5e a disabled effect to enable for such a save).
 * - Call the Undead and Steam Cloud (Very Rare+): DDB's Banishment cast at DC 16 + the bonus against
 *   an Undead, and Fog Cloud without Concentration, each once per dusk.
 * - Afterlife Express (Legendary): DDB's Ghastly Charge cast, twice a dusk.
 */
export default class WhistleOfTheVagrant extends CrookedMoonRelic {

  static UNDAUNTED = "Undaunted";

  get relicKey(): string {
    return "ddbWhistleOfTheVagrant";
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  /** DDB's root record carries the Very Rare Necrotic Resistance, but the root builds at Rare. */
  override get clearAutoEffects(): boolean {
    return this.isRoot;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Sense the Undead", {
        activationType: "bonus",
        condition: "Detect the presence and location of Undead within 60 feet, even through Total Cover of anything but iron or lead",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Advantage on saving throws against the Frightened condition.";
    return [
      {
        name: WhistleOfTheVagrant.UNDAUNTED,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("riderStatuses.frightened", 20, "flags.automated-conditions-5e.save.advantage"),
          helper.ac5eChange(
            `optin; name=${WhistleOfTheVagrant.UNDAUNTED}; description=A saving throw to end the Frightened condition; rollingActor.statuses.frightened && !riderStatuses.frightened`,
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: WhistleOfTheVagrant.UNDAUNTED,
        ac5eNever: true,
        changes: DICTIONARY.actor.abilities.map((ability) => helper.abilitySaveRollModeChange(ability.value, helper.ADVANTAGE)),
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for such a save.` },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { ...this.rootOverride, retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    // the root carries every rarity's casts but builds at Rare
    if (this.isRoot) removeItemCasts(this.data, ["Banishment", "Fog Cloud", "Ghastly Charge"]);
    setItemCastUses(this.data, { limited: ["Gentle Repose", "Banishment", "Fog Cloud"], period: "dusk" });
    setItemCastUses(this.data, { limited: ["Ghastly Charge"], period: "dusk", max: "2" });
    setItemCastDetails(this.data, {
      "Gentle Repose": {
        activation: actionActivation("Blow the whistle: every dead body within 30 feet of you"),
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "object",
          count: "",
          choice: false,
          special: "Every dead body within 30 feet",
          template: templatePatch({ count: "", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" }),
        }),
      },
      "Banishment": {
        dc: this.dc,
        activation: actionActivation("Blow the whistle: an Undead creature, sent to a harmless train-like demiplane; one with Legendary Actions automatically succeeds. Held for the full duration, it arrives in an appropriate afterlife"),
      },
      "Fog Cloud": { ignoreProperties: ["concentration"] },
      "Ghastly Charge": { activation: actionActivation("It takes the form of a ghost train") },
    });
  }

}
