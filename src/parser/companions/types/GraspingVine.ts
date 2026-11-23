import logger from "../../../lib/Logger";
import DDBCompanionMixin from "../DDBCompanionMixin";
import { SUMMONS_ACTOR_STUB } from "./_data";

export async function getGraspingVines({
  ddbParser, // this,
  document, // this.data,
  raw, // this.ddbDefinition.description,
  text, // this.data.system.description,
}: ICompanionData): Promise<ICompanionResult> {

  logger.verbose("getGraspingVines", {
    ddbParser,
    document,
    raw,
    text,
  });

  let stub = foundry.utils.mergeObject(foundry.utils.deepClone(SUMMONS_ACTOR_STUB()), {
    "name": "Grasping Vine",
    "prototypeToken": {
      name: "Grasping Vine",
      disposition: 1,
      texture: {
        src: "icons/magic/nature/root-vine-beanstalk-moon.webp",
        scaleX: 1,
        scaleY: 1,
      },
    },
    system: {
      details: {
        type: {
          value: null,
          custom: "Summon",
        },
      },
      // the 2014 vine (a Dexterity save pull) is its own actor: the summons compendium ids an
      // actor by name and ruleset, so without it both printings shared one document
      ...(ddbParser.is2014 ? { source: { rules: "2014" } } : {}),
    },
    img: "icons/magic/nature/root-vine-beanstalk-moon.webp",
  }) as I5eMonsterData;

  const description = `<p><em><strong>Vine Attack.</strong></em> ${(ddbParser.is2014 ? raw : raw.split("\r\n")[1]).replace("<p>", "")}</p>`;

  // the vine's monster enricher (VineAttack) shapes the 2014 lash and the 2024 attack differently
  const manager = new DDBCompanionMixin(description, { forceRulesVersion: ddbParser.is2014 ? "2014" : "2024" }, { addMonsterEffects: true });
  manager.npc = stub;
  const features = await manager.getFeature(description, "action");
  stub.items = features;
  stub = await DDBCompanionMixin.addEnrichedImageData(stub, ddbParser.is2014 ? "2014" : "2024");
  const enriched = foundry.utils.getProperty(document, "flags.monsterMunch.enrichedImages");

  // console.warn("Grasping Vine", {
  //   stub: deepClone(stub),
  //   enriched,
  // });

  // the 2024 vine keeps the key (and so the document) both printings used to share
  const result: ICompanionResult = {
    [ddbParser.is2014 ? "GraspingVine2014" : "GraspingVine"]: {
      name: "Grasping Vine",
      version: enriched ? "2" : "1",
      required: null,
      isJB2A: false,
      needsJB2A: false,
      needsJB2APatreon: false,
      folderName: "Grasping Vine",
      data: stub,
    },
  };

  logger.verbose("Grasping Vine result", result);
  return result;
}
