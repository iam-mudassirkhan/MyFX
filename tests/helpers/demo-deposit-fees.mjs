// The local test server supplies explicit fee data for its synthetic bank deposit.
export const demoDepositFees = {
  name: 'isolated-demo-deposit-fees',
  enforce: 'pre',
  transform(code, id) {
    if (!id.replaceAll('\\', '/').endsWith('/src/dashboard/depositConfig.ts')) return
    return { code: code + '\nObject.assign(depositOptions.methods[0], { fees: { providerMinor: 0, brokerageMinor: 0 } });\n', map: null }
  },
}
