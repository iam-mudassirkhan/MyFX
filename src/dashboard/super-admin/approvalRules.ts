export const approvalRuleCatalog = [
  {id:'withdrawals',name:'Withdrawals',scope:'Withdrawal review',protected:true,source:'Shared withdrawal requests',
    behavior:'Review metadata only. Reservations and payouts remain controlled by the withdrawal service.'},
  {id:'kyc-rejection',name:'KYC rejection',scope:'Verification rejection',protected:true,source:'Shared KYC submissions',
    behavior:'Review metadata only. No verification status or documents are changed.'},
  {id:'deposit-review',name:'Deposit review',scope:'Pending deposit review',protected:true,source:'Shared deposit requests',
    behavior:'Protected review metadata only. No payment confirmation, settlement or account credit is connected.'},
  {id:'manual-credit',name:'Manual bonus / credit',scope:'Manual financial credit',protected:true,source:'Future workflow',
    behavior:'No credit execution or request source is connected.'},
  {id:'promotions',name:'Promotions create / edit',scope:'Promotion changes',protected:false,source:'Future workflow',
    behavior:'Configurable preview only. Promotion publishing is unchanged.'},
  {id:'lead-export',name:'Lead export',scope:'Client / IB data export',protected:false,source:'Future workflow',
    behavior:'Configurable preview only. Existing export authorization is unchanged.'},
] as const
export type RuleId=typeof approvalRuleCatalog[number]['id']
export type RuleConfig={id:RuleId;required:boolean;approver:'SUPER_ADMIN'}
export function ruleDefinition(id:string) {return approvalRuleCatalog.find(r=>r.id===id)}
export function defaultRules():RuleConfig[] {
  return approvalRuleCatalog.map(r=>({id:r.id,required:true,approver:'SUPER_ADMIN'}))
}
export function validRule(config:RuleConfig) {
  const rule=config && ruleDefinition(config.id)
  return !!rule && typeof config.required==='boolean' && config.approver==='SUPER_ADMIN' && (!rule.protected || config.required)
}
