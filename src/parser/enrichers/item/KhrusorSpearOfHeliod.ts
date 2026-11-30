import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemCast, itemProperty, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Khrusor, Spear of Heliod (Mythic Odysseys of Theros): +3 and an extra 2d8 radiant on a hit
 * (DDB's modifiers); 10 charges regaining 1d6 + 4 at dawn, set here: DDB's record has no limited
 * use, and the parser reads charges from the text only when munching. It sheds sunlight,
 * bright for 30 feet and dim for 30 more. Sun's Retaliation: once per dawn, a reaction melee
 * attack against a creature within 5 feet that damaged you, which on a hit blinds it until the
 * start of its next turn. Spells: guiding bolt (1 charge), daylight (3, on the spear's tip) and
 * sunbeam (6), save DC 18; a live munch ships the casts (the capture has none), which get the DC
 * and charges here. A Piety 3+ worshiper gains 15 temporary hit points each
 * dawn (Blessing of the Sun). The attack loses the turn the parser read from the blinding.
 */
export default class KhrusorSpearOfHeliod extends DDBEnricherData {

  static RETALIATION = "Sun's Retaliation";

  static CASTS: { spell: string; charges: number }[] = [
    { spell: "Guiding Bolt", charges: 1 },
    { spell: "Daylight", charges: 3 },
    { spell: "Sunbeam", charges: 6 },
  ];

  override get activity(): IDDBActivityData {
    return { data: { duration: { value: null, units: "", special: "", override: true } } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const radiant = [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["radiant"] })];
    const blessing = itemProperty("Blessing of the Sun", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      condition: "Each dawn, if you are a worshiper of Heliod with a piety of 3 or higher",
      selfTarget: true,
      uses: { max: "1", period: "dawn" },
      noeffect: true,
      data: { duration: { value: "", units: "inst", special: "", override: true } },
    });
    return [
      {
        init: {
          name: KhrusorSpearOfHeliod.RETALIATION,
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
          id: utils.namedIDStub(KhrusorSpearOfHeliod.RETALIATION, { prefix: "ddbItem" }),
        },
        build: {
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          generateConsumption: false,
          includeBaseDamage: true,
          damageParts: radiant,
          activationOverride: { type: "reaction", value: 1, condition: "When you take damage from a creature within 5 feet of you" },
          generateRange: true,
          rangeOverride: { override: true, value: "5", units: "ft", special: "" },
        },
        overrides: {
          addActivityConsume: true,
          allowCritical: true,
          data: {
            attack: { type: { value: "melee", classification: "weapon" } },
            damage: { includeBase: true, parts: radiant },
            duration: { value: "", units: "inst", special: "", override: true },
            uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
          },
        },
      },
      {
        ...blessing,
        build: {
          ...blessing.build,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "15", types: ["temphp"] }),
        },
      },
      ...KhrusorSpearOfHeliod.CASTS
        .filter((cast) => !shipped.includes(cast.spell))
        .map((cast) => itemCast(cast.spell, { charges: cast.charges, dc: 18 })),
    ];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, KhrusorSpearOfHeliod.CASTS.map((cast) => ({ ...cast, dc: 18 })));
    setItemCastDetails(data, {
      Daylight: {
        target: {
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
          affects: { count: "1", type: "object", choice: false, special: "The tip of the spear only" },
          prompt: false,
        } as Omit<I5eActivityTarget, "override">,
      },
    });
  }

  // the charges, and the two dawn properties' own uses kept on re-import
  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "10", [{ period: "dawn", type: "formula", formula: "1d6+4" }]),
      retainActivityUseSpent: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Khrusor: Blinded",
        activityMatch: KhrusorSpearOfHeliod.RETALIATION,
        statuses: ["Blinded"],
        options: { transfer: false, durationSeconds: null, expiry: "targetStart", description: "Blinded until the start of its next turn." },
      },
      {
        name: "Khrusor: Luminous",
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "The spear sheds sunlight: bright light in a 30-foot radius and dim light for an additional 30 feet.",
        },
        tokenChanges: [
          helper.upgradeChange(30, 20, "token.light.bright"),
          helper.upgradeChange(60, 20, "token.light.dim"),
          helper.overrideChange("#ffe9a8", 20, "token.light.color"),
          helper.overrideChange("0.3", 20, "token.light.alpha"),
        ],
      },
    ];
  }

}
