/**
 * Barrel re-export for button flow guards & component resize configs.
 * Split into focused modules under ./layout/.
 */
export {
  MIN_BTN_HEIGHT,
  MIN_BTN_WIDTH,
  isButtonLikeComponent,
  isTextSizedComponent,
  isFlowLayoutButton,
  wasIntentionallyAbsolute,
} from './layout/layoutPredicates'
export {
  keepFlowButtonInFlow,
  enforceFlowButtonSize,
  healLiveFlowButtons,
  TEXT_SIZE_ALIGN_CANVAS_CSS,
} from './layout/buttonFlowGuard'
export {
  FLOW_BUTTON_RESIZABLE,
  OVERLAY_BUTTON_RESIZABLE,
  configureFlowButtonResizable,
  FLOW_BLOCK_RESIZABLE,
  ABSOLUTE_BLOCK_RESIZABLE,
  INLINE_ELEMENT_RESIZABLE,
  isResizableBlockContainer,
  configureBlockResizable,
  ensureComponentResizable,
  applyTextSizeAlignment,
  healFlowButtonsInEditor,
} from './layout/resizableConfigs'
