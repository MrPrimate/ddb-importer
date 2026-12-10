import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { toggleOffChanges } from "../data/SelfEnchant";
import {
  itemActivity,
  itemActivityId,
  itemCast,
  itemCastId,
  itemFeature,
  itemProperty,
  removeItemCasts,
  removeItemSpellListEntries,
} from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Scroll of the Jester: reading it ("Cast", an action) spends the scroll and is a self-enchantment
 * that lasts while you concentrate, up to 1 minute. The enchantment gives the scroll 9 uses, one per
 * jester, and its riders are what the jesters allow, so they only appear while it is applied: the
 * Enthrall save (DC 15 Wisdom, creatures of your choice within 60 feet, charmed for 1 minute without
 * concentration), a summon placing a jester (Invoke Duplicity's illusionary duplicate), the spells
 * (save DC 15, no concentration), each spending its jester cost from those uses, and the bonus action
 * and reaction swaps, which spend one jester each. Using Cast again dismisses the jesters.
 *
 * The read spends the scroll's quantity rather than a use, so the scroll stays on the sheet at
 * quantity 0 and the enchantment, and its uses, outlive it. Enthrall is the reading's charm rather
 * than a spell the scroll casts, so DDB's Enthrall cast is removed.
 */
export default class ScrollOfTheJester extends DDBEnricherData {

  static CAST = "Cast";

  static END = "Dismiss Jesters";

  static ENTHRALL = "Enthrall";

  static SWAP = "Jester Swap";

  static SWAP_REACTION = "Jester Swap (Reaction)";

  static PLACE = "Place Jester";

  static JESTERS = 9;

  static DC = 15;

  static JESTER_SPELLS: [string, number][] = [
    ["Charm Person", 1],
    ["Color Spray", 1],
    ["Confusion", 4],
    ["Greater Invisibility", 4],
    ["Tasha's Hideous Laughter", 1],
    ["Hypnotic Pattern", 3],
    ["Levitate", 2],
    ["Major Image", 3],
  ];

  static RIDER_EFFECT_ID = utils.namedIDStub("Scroll of the Jester Jesters", { prefix: "ddb" });

  /** The activities that exist only while the jesters do, as riders of Cast's enchantment. */
  static get RIDER_IDS(): string[] {
    return [
      itemActivityId(ScrollOfTheJester.ENTHRALL),
      itemActivityId(ScrollOfTheJester.PLACE),
      itemActivityId(ScrollOfTheJester.SWAP),
      itemActivityId(ScrollOfTheJester.SWAP_REACTION),
      ...ScrollOfTheJester.JESTER_SPELLS.map(([spell]) => itemCastId(spell)),
    ];
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get summonsFunction(): ((data: ICompanionData) => Promise<ICompanionResult>) | null {
    return DDBImporter.lib.DDBSummonsInterface.getDuplicate;
  }

  override get generateSummons(): boolean {
    return true;
  }

  get readScroll(): IDDBAdditionalActivity {
    return itemActivity(ScrollOfTheJester.CAST, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
      noeffect: false,
      allowMagical: true,
      activationType: "action",
      activationCondition: "Read the scroll: you become a jester and 8 illusory jesters appear within 30 feet of you",
      // the read spends one scroll from the stack; the jesters are the item's uses while it lasts
      additionalConsumptionTargets: [
        { type: "material", target: this.documentIdentifier, value: "1", scaling: { mode: "", formula: "" } },
      ],
      data: {
        enchant: { self: true },
        restrictions: { allowMagical: true },
        duration: activityDuration({ units: "minute", value: "1", concentration: true }),
      },
    }, {
      activationOverride: { type: "action", value: 1, condition: "" },
    });
  }

  get enthrall(): IDDBAdditionalActivity {
    return itemProperty(ScrollOfTheJester.ENTHRALL, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      save: { ability: ["wis"], formula: `${ScrollOfTheJester.DC}` },
      activationType: "special",
      condition: "When the jesters appear: each creature of your choice within 60 feet of you, or be charmed as if by enthrall (no concentration required)",
      template: { type: "radius", size: "60" },
      range: { value: null, units: "self" },
      data: {
        target: { affects: { choice: true } },
        duration: activityDuration({ units: "minute", value: "1", concentration: false }),
      },
    });
  }

  get placeJester(): IDDBAdditionalActivity {
    return {
      init: { name: ScrollOfTheJester.PLACE, type: DDBEnricherData.ACTIVITY_TYPES.SUMMON, id: itemActivityId(ScrollOfTheJester.PLACE) },
      build: {
        generateSummon: true,
        generateActivation: true,
        activationOverride: {
          type: "special",
          value: null,
          condition: "When the jesters appear: each appears in a random unoccupied space within 30 feet of you, and disappears if it takes damage or is more than 120 feet from you",
        },
      },
      overrides: {
        noTemplate: true,
        noConsumeTargets: true,
        profileKeys: [{ count: 1, name: "IllusionaryDuplicate" }],
        data: {
          range: { value: "30", units: "ft", special: "", override: true },
          duration: activityDuration({ units: "minute", value: "1", special: "While the jesters remain", concentration: false }),
        },
      },
    };
  }

  get swaps(): IDDBAdditionalActivity[] {
    const options = {
      type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
      charges: "1",
      range: { value: "120", units: "ft" as TDistanceUnit },
    };
    return [
      itemFeature(ScrollOfTheJester.SWAP, {
        ...options,
        activationType: "bonus",
        condition: "Expend a jester to teleport imperceptibly, swapping places with it; it disappears after it arrives in your original space",
      }),
      itemFeature(ScrollOfTheJester.SWAP_REACTION, {
        ...options,
        activationType: "reaction",
        condition: "When you take damage: expend a jester to teleport imperceptibly, swapping places with it; it disappears after it arrives in your original space",
      }),
    ];
  }

  /** A spell cast by expending jesters (save DC 15, no concentration), from you or a jester you can see. */
  jesterCast(spell: string, jesters: number): IDDBAdditionalActivity {
    const cast = itemCast(spell, { charges: jesters, dc: ScrollOfTheJester.DC });
    const spellOverride = cast.build?.spellOverride;
    return {
      ...cast,
      build: {
        ...cast.build,
        spellOverride: spellOverride
          ? { ...spellOverride, properties: ["vocal", "somatic", "material", "concentration"] }
          : spellOverride,
      },
      overrides: {
        ...cast.overrides,
        data: {
          activation: {
            type: "action",
            value: 1,
            condition: `Expend ${jesters} jester${jesters === 1 ? "" : "s"}; the spell can originate from you or from a jester you can see`,
            override: true,
          },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      this.readScroll,
      this.enthrall,
      this.placeJester,
      ...this.swaps,
      ...ScrollOfTheJester.JESTER_SPELLS.map(([spell, jesters]) => this.jesterCast(spell, jesters)),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Scroll of the Jester: Jesters",
        options: {
          transfer: true,
          durationSeconds: null,
          description: "You look like a jester, and your illusory jesters remain while you concentrate, up to 1 minute. Each shares your AC, initiative, speed and saving throw bonuses; you can move them, see, hear and speak through them, and a creature with truesight can tell which jester is you. When the last jester disappears, any effects or spells created by the scroll or its jesters end.",
        },
        data: { _id: ScrollOfTheJester.RIDER_EFFECT_ID },
      },
      {
        name: "Scroll of the Jester",
        type: "enchant",
        activityMatch: ScrollOfTheJester.CAST,
        changes: [
          ...toggleOffChanges(ScrollOfTheJester.END, { concentration: true }),
          DDBEnricherData.ChangeHelper.overrideChange(`${ScrollOfTheJester.JESTERS}`, 20, "system.uses.max"),
        ],
        options: {
          durationSeconds: 60,
          description: `The jesters are out: the scroll has ${ScrollOfTheJester.JESTERS} uses, one per jester.`,
        },
        data: {
          flags: {
            ddbimporter: {
              activityRiders: ScrollOfTheJester.RIDER_IDS,
              effectRiders: [ScrollOfTheJester.RIDER_EFFECT_ID],
            },
          },
        },
      },
      {
        name: "Enthralled",
        activityMatch: ScrollOfTheJester.ENTHRALL,
        statuses: ["Charmed"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Charmed by the reader of the Scroll of the Jester, as if by enthrall: Disadvantage on Wisdom (Perception) checks made to perceive any creature other than the reader. Ends early if the last jester disappears.",
        },
      },
    ];
  }

  // the scroll's own use is the read (spent from its quantity instead); the enchantment gives it the jesters
  override get override(): IDDBOverrideData {
    return {
      trackingEffect: false,
      uses: { spent: 0, max: "", recovery: [], autoDestroy: false },
    };
  }

  override async cleanup(): Promise<void> {
    // DDB's Enthrall cast is the reading's charm, and anything else the parser read from the text is
    // one of the activities above
    removeItemCasts(this.data, [ScrollOfTheJester.ENTHRALL]);
    removeItemSpellListEntries(this, [ScrollOfTheJester.ENTHRALL]);
    const keep = new Set([itemActivityId(ScrollOfTheJester.CAST), ...ScrollOfTheJester.RIDER_IDS]);
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const id of Object.keys(activities)) {
      if (!keep.has(id)) delete activities[id];
    }
  }

}
