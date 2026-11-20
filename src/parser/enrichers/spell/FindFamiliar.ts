import DDBEnricherData from "../data/DDBEnricherData";

export default class FindFamiliar extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Summon",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const lookupName = this.ddbParser.lookupName ?? "";
    // companions/types/FindFamiliar.ts lists the forms for each of these activity names
    const name = lookupName === "Pact of the Chain"
      ? "Find Familiar (Expanded Options)"
      : lookupName === "Strixhaven Mascot"
        ? "Find Familiar (Strixhaven Mascot)"
        : null;
    if (!name) return [];
    return [
      {
        init: {
          name,
          type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
        },
        build: {

        },
        overrides: {
          noTemplate: true,
          func: async ({ activity }) => {
            await this.ddbParser.ddbCompanionFactory?.addCRSummoning(activity);
          },
        },
      },
    ];
  }

}
