import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import BasicActions from "./BasicActions";
import { emptyTargetTemplate } from "../../data/ActivityShapes";

interface IMonsterTeleport {
  distance: string;
  rider: boolean;
}

/**
 * Self-teleport monster features (Teleport, Psychic Step, Deathly Teleport, ...) routed through
 * GENERIC_FEATURE_NAME.
 *
 * Only the first sentence mentioning a teleport is read, so later sentences such as "each creature
 * within 10 feet of the space it left" never supply the distance. The creature must be moving
 * itself: passive or other-target wording ("is teleported", "teleport the target") and travel the
 * native teleport planner cannot place (planes, miles, resting places, remembered locations) keep
 * the parser's default activity.
 *
 * When the source also rolls a save or damage, the parser's activities stay primary and a costless
 * teleport is appended. Otherwise the primary activity becomes the teleport; activation is
 * deliberately left to the parser so action, bonus, reaction, legendary cost and recharge/uses
 * consumption survive. Healing is not a rider: the parser already adds heals as additional
 * activities, so Recuperative Teleport lands as teleport + heal.
 *
 * A standard action the feature also offers (Hidden Step "teleports ... and takes the Hide
 * action") is added after the teleport, through BasicActions: one written into the teleport's own
 * sentence is a free follow-up of the same use.
 *
 * The parser reads "within 30 feet of itself" as an area, so the teleport clears the template in
 * full: the hint merges into the parser's target, and an empty object would keep its type.
 *
 * No ATL, AC5e or midi effects: a teleport has no ongoing state to automate.
 */
export default class Teleport extends _MonsterFeatureSupport {
  static UNSUPPORTED = /\bplanes?\b|demiplane|\bmiles?\b|resting place|familiar with|has (?:seen|visited)|\bmount\b|\bsteed\b|\btrees?\b/i;

  /**
   * "teleports", or "disappears into the darkness and reappears in an unoccupied space" (Shadow
   * Traveler), where the subject that vanishes is the one that moves.
   */
  static MOVE = /\bteleport|\bdisappears\b[^.]*?\breappears in an unoccupied space\b/i;

  static NOT_SELF = /\b(?:is|be|are) teleported\b|\bteleports? (?:the|a|one) (?:target|creature)\b/i;

  /**
   * Whether the subject of "disappears" is someone else: the clause before it names a target,
   * creature or ally, or opens with a relative pronoun ("touches an ally, who then disappears"). A
   * clause earlier in the sentence ("If the creature is in shadow, the sprite disappears") does not
   * count, nor does "the fey and anything that it carries disappears".
   */
  static otherDisappears(sentence: string): boolean {
    const at = sentence.search(/\bdisappears\b/i);
    if (at < 0) return false;
    const clause = sentence.slice(0, at).split(/[,;]/).at(-1) ?? "";
    return (/^\s*(?:who|which)\b/i).test(clause) || (/\b(?:target|creature|ally|allies|willing)\b/i).test(clause);
  }

  _teleport: IMonsterTeleport | null | undefined;

  /**
   * The distance of the first self-teleport in the text, or null when there is none the native
   * teleport planner can place. Shared with features whose teleport rides on another benefit
   * (SelfResistance's Blessing of the Raven Queen).
   */
  static selfTeleportDistance(text: string): string | null {
    const sentence = text.split(/(?<=\.)\s+/).find((s) => Teleport.MOVE.test(s));
    if (!sentence || Teleport.NOT_SELF.test(sentence) || Teleport.UNSUPPORTED.test(sentence)) return null;
    if (!(/\bteleport/i).test(sentence) && Teleport.otherDisappears(sentence)) return null;

    // "up to" wins over "within": "teleports itself or a willing demon within 10 feet of itself up to 60 feet"
    const afterTeleport = sentence.slice(sentence.search(Teleport.MOVE));
    const match = afterTeleport.match(/up to (\d+) (?:feet|foot|ft)/i)
      ?? afterTeleport.match(/within (\d+) (?:feet|foot|ft)/i)
      ?? afterTeleport.match(/^teleports? (\d+) (?:feet|foot|ft)/i);
    return match?.[1] ?? null;
  }

  /** Parse the travel distance and whether the teleport rides on another roll. */
  get teleport(): IMonsterTeleport | null {
    if (this._teleport !== undefined) return this._teleport;
    this._teleport = null;

    const distance = Teleport.selfTeleportDistance(this.text);
    if (!distance) return null;

    const rider = this.save() !== null || this.damageTokens(this.text).length > 0;

    this._teleport = { distance, rider };
    return this._teleport;
  }

  override get type(): IDDBActivityType | null {
    const teleport = this.teleport;
    return teleport && !teleport.rider ? "teleport" : null;
  }

  override get activity(): IDDBActivityData | null {
    const teleport = this.teleport;
    if (!teleport || teleport.rider) return null;
    return {
      data: {
        range: { override: true, value: teleport.distance, units: "ft", special: "" },
        target: {
          override: true,
          prompt: false,
          affects: { count: "1", type: "self" },
          template: emptyTargetTemplate(),
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const teleport = this.teleport;
    const activities: IDDBAdditionalActivity[] = [];
    if (teleport?.rider) {
      activities.push(this.extra("Teleport", "ddbTeleport00001", "teleport", {
        rangeOverride: { override: true, value: teleport.distance, units: "ft", special: "" },
        targetOverride: { prompt: false, affects: { count: "1", type: "self" }, template: emptyTargetTemplate() },
      }));
    }
    activities.push(...BasicActions.offerActivities(this, BasicActions.offersFor(this), { partOf: this.key }));
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    return BasicActions.offerEffects(BasicActions.offersFor(this));
  }
}
