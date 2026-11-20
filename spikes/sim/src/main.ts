import { waitForEvenAppBridge, TextContainerProperty, CreateStartUpPageContainer, TextContainerUpgrade, OsEventTypeList } from '@evenrealities/even_hub_sdk'

const bridge = await waitForEvenAppBridge()
const ring = [
  'INCOMING CALL           @alwayswincrypto',
  '',
  'LONG ETH  20x   entry 3030   SL 2980',
  'TP 3100 / 3190 / 3270 / 3370',
  '',
  'Caller record  31 calls  TP1 42%  -0.3R avg',
  'Your order     risk 1%  size 0.40 ETH',
  '',
  'tap answer    double-tap decline',
].join('\n')

const card = new TextContainerProperty({ xPosition: 0, yPosition: 0, width: 576, height: 288, borderWidth: 0, borderColor: 5, paddingLength: 8, containerID: 1, containerName: 'card', content: ring, isEventCapture: 1 })
console.log('page', await bridge.createStartUpPageContainer(new CreateStartUpPageContainer({ containerTotalNum: 1, textObject: [card] })))

const show = (content: string) => bridge.textContainerUpgrade(new TextContainerUpgrade({ containerID: 1, containerName: 'card', content }))
const typeOf = (e?: { eventType?: OsEventTypeList }) => (e ? e.eventType ?? OsEventTypeList.CLICK_EVENT : null)

bridge.onEvenHubEvent(event => {
  const t = typeOf(event.sysEvent) ?? typeOf(event.textEvent)
  console.log('event', t, 'source', event.sysEvent?.eventSource)
  if (t === OsEventTypeList.DOUBLE_CLICK_EVENT) show('DECLINED  @alwayswincrypto ETH long')
  else if (t === OsEventTypeList.CLICK_EVENT) show('ANSWERED  LONG ETH 0.40 @ 3030\nstop 2980 on book')
})
