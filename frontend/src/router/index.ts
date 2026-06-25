export const appTabs = ['dashboard', 'hardware'] as const

export type AppTab = (typeof appTabs)[number]
