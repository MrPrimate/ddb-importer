import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, itemProperty, offMidiHitPath } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Crypt Keeper Glaive (The Griffon's Saddlebag: Book One): a +3 glaive (DDB's bonus). Reducing a
 * hostile Small or larger creature to 0 HP with it gives 1d10 temporary hit points (Grim Harvest),
 * and the next melee hit with it while it glows deals extra necrotic damage equal to them (Haze
 * Strike, a damage roll with the amount entered as its situational bonus, in place of DDB's
 * restricted 1d10). Both fade after 1 minute: a Grim Harvest marker effect, the leftover temporary
 * hit points removed by hand. Six Feet Under: the first hit on each of your turns against a Prone
 * target deals maximum damage. AC5e maximises it once per turn; the macro activity works it out for
 * tables without AC5e.
 */
export default class CryptKeeperGlaive extends DDBEnricherData {

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      offMidiHitPath(itemHeal("Grim Harvest", DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["temphp"] }), {
        condition: "You reduce a Small or larger creature that is Hostile to you to 0 Hit Points with the glaive. They are lost after 1 minute",
        selfTarget: true,
        noeffect: false,
      })),
      itemProperty("Haze Strike", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ bonus: "0", types: ["necrotic"] })],
        condition: "The next time you hit with a melee attack using the glaive while it glows from Grim Harvest (within 1 minute): enter the temporary hit points gained as the situational bonus",
        range: { value: null, units: "spec", special: "The target you hit" },
        noeffect: true,
        data: {
          duration: instantDuration(),
          midiProperties: { otherActivityCompatible: false },
        },
      }),
      DDBEnricherData.maximumDamageActivity({
        condition: "The first time on each of your turns that you hit a Prone target with this weapon",
        parameters: { title: "Six Feet Under", thisItem: true },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      DDBEnricherData.maximumDamageEffect({
        name: "Six Feet Under",
        description: "The first hit on each of your turns against a Prone target deals maximum damage.",
        condition: `isTurn && ${DDBEnricherData.ChangeHelper.ac5eSelfItemCondition()} && opponentActor.statuses.prone`,
        oncePerTurn: true,
      }),
      {
        name: "Crypt Keeper Glaive: Grim Harvest",
        activityMatch: "Grim Harvest",
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "The glaive glows: your next melee hit with it deals extra Necrotic damage equal to the temporary hit points Grim Harvest gave (Haze Strike). When this ends, remove any of those temporary hit points you still have.",
        },
      },
    ];
  }

}
