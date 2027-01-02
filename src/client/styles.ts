export const PAGE_CSS = `
      .ld-page{height:100%;min-height:0;overflow-y:auto;overflow-x:hidden;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:inherit;font-size:14px;line-height:1.5;box-sizing:border-box;container-type:inline-size;text-align:left;}
      .ld-page *,.ld-page *::before,.ld-page *::after{box-sizing:border-box;}
      .ld-page button,.ld-page input,.ld-page textarea{font:inherit;}
      .ld-page button{cursor:pointer;}
      .ld-page button:disabled{cursor:not-allowed;opacity:.48;}
      .ld-page :focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}
      .ld-icon{display:block;flex:none;}
      .ld-shell{width:min(1180px,100%);margin:0 auto;padding:calc(var(--dsh-frame-top-clearance,0px) + 26px) clamp(16px,3.6vw,40px) 44px;display:flex;flex-direction:column;gap:18px;}
      .ld-header{display:flex;align-items:flex-end;justify-content:space-between;flex-wrap:wrap;gap:10px 16px;}
      .ld-kicker{display:inline-flex;align-items:center;gap:8px;color:var(--dsw-alias-brand-primary);font-size:11.5px;font-weight:700;letter-spacing:.095em;text-transform:uppercase;}
      .ld-title-row{display:flex;align-items:baseline;gap:4px 14px;flex-wrap:wrap;min-width:0;}
      .ld-title{margin:5px 0 7px;font-size:clamp(27px,2.8vw,35px);line-height:1.12;font-weight:700;letter-spacing:-.025em;}
      .ld-subtitle{margin:0;color:var(--dsw-alias-label-secondary);font-size:14px;line-height:1.6;max-width:700px;}
      .ld-h2{margin:0;font-size:16px;line-height:1.35;font-weight:650;letter-spacing:-.01em;}
      .ld-h3{margin:0 0 5px;font-size:15px;font-weight:650;}
      .ld-sub{margin:4px 0 0;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:1.55;}
      .ld-card{min-width:0;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:16px;padding:18px;}
      .ld-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;margin-bottom:14px;}
      .ld-section-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:12px;}
      .ld-nearby-heading{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;min-width:0;}
      .ld-nearby-heading .ld-sub{margin:0;}
      .ld-overline{font-size:11px;font-weight:700;letter-spacing:.085em;color:var(--dsw-alias-label-secondary);text-transform:uppercase;}
      .ld-label{display:block;font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-secondary);margin-bottom:7px;}
      .ld-time{flex:none;color:var(--dsw-alias-label-secondary);font-size:11.5px;white-space:nowrap;}
      .ld-page code{font-family:ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",monospace;}
      .ld-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:36px;padding:0 14px;border-radius:10px;border:1px solid transparent;font-size:13px;font-weight:650;line-height:1;white-space:nowrap;transition:background-color .14s ease,border-color .14s ease,color .14s ease,filter .14s ease;}
      .ld-btn-sm{height:30px;padding:0 10px;border-radius:8px;font-size:12.5px;gap:6px;}
      .ld-btn-primary{background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);border-color:var(--dsw-alias-brand-primary);}
      .ld-btn-primary:not(:disabled):hover{filter:brightness(1.06);}
      .ld-btn-secondary{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary);}
      .ld-btn-secondary:not(:disabled):hover{border-color:var(--dsw-alias-border-l2);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 7%,var(--dsw-alias-bg-layer-2));}
      .ld-btn-danger-text{color:var(--dsw-alias-state-error-primary);}
      .ld-btn-danger-text:not(:disabled):hover{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 40%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,var(--dsw-alias-bg-layer-2));}
      .ld-icon-btn{width:30px;height:30px;padding:0;border:none;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;flex:none;}
      .ld-icon-btn:not(:disabled):hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);}
      .ld-link{display:inline-flex;align-items:center;gap:5px;padding:2px 0;border:none;background:none;color:var(--dsw-alias-brand-primary);font-size:12px;font-weight:600;line-height:1.4;text-decoration:none;white-space:nowrap;}
      .ld-link:not(:disabled):hover{text-decoration:underline;text-underline-offset:3px;}
      .ld-input{min-width:0;max-width:380px;height:32px;border:none;background:color-mix(in srgb,var(--dsw-alias-label-primary) 5%,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary);border-radius:9px;padding:0 10px;transition:box-shadow .2s ease;}
      .ld-textarea{display:block;width:100%;min-height:132px;resize:vertical;border:none;border-radius:12px;padding:12px 13px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 5%,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary);line-height:1.65;transition:box-shadow .2s ease;}
      .ld-input:focus,.ld-textarea:focus{box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,transparent),0 3px 10px color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);outline:none;}
      .ld-page .ld-input:focus-visible,.ld-page .ld-textarea:focus-visible{outline:none;}
      .ld-textarea::placeholder{color:var(--dsw-alias-label-secondary);opacity:.78;}
      .ld-self{display:flex;align-items:flex-start;gap:14px;}
      .ld-self-body{flex:1;min-width:0;}
      .ld-self-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;}
      .ld-self-title{flex:1;min-width:0;}
      .ld-self-name-row{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;min-width:0;}
      .ld-self-actions{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:6px;flex:none;}
      .ld-self-name{font-size:18px;font-weight:650;line-height:1.35;overflow-wrap:anywhere;}
      .ld-status-inline{display:inline-flex;align-items:center;gap:6px;color:var(--dsw-alias-label-primary);font-size:12px;line-height:1.4;font-weight:600;}
      .ld-self-detail{min-width:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.4;overflow-wrap:anywhere;}
      .ld-dot{width:7px;height:7px;border-radius:999px;display:inline-block;flex:none;background:var(--dsw-alias-state-idle-primary);}
      .ld-dot-sm{width:6px;height:6px;}
      .ld-dot-ok{background:var(--dsw-alias-state-success-primary);}
      .ld-dot-warn{background:var(--dsw-alias-state-warn-primary);}
      .ld-dot-err{background:var(--dsw-alias-state-error-primary);}
      .ld-dir{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:1px dashed var(--dsw-alias-border-l1);font-size:12px;color:var(--dsw-alias-label-secondary);}
      .ld-dir code{min-width:0;max-width:100%;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary);}
      .ld-dir-actions{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;}
      .ld-dir-form{display:flex;flex-direction:column;gap:2px;margin-top:10px;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-2);}
      .ld-dir-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;}
      .ld-dir-row .ld-input{flex:1 1 260px;max-width:none;height:32px;}
      .ld-dir-form .ld-sub{margin:4px 0 0;}
      .ld-name-form{display:flex;flex-direction:column;gap:2px;}
      .ld-name-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;}
      .ld-name-row .ld-input{flex:1;}
      .ld-avatar{width:40px;height:40px;border-radius:12px;flex:none;display:inline-flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 15%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-brand-primary);font-size:13px;font-weight:700;letter-spacing:.02em;}
      .ld-avatar-lg{width:48px;height:48px;border-radius:14px;font-size:15px;}
      .ld-avatar-sm{width:26px;height:26px;border-radius:8px;font-size:11px;letter-spacing:.01em;}
      .ld-avatar-emoji{font-size:22px;font-weight:400;line-height:1;letter-spacing:0;}
      .ld-avatar-lg.ld-avatar-emoji{font-size:27px;}
      .ld-avatar-sm.ld-avatar-emoji{font-size:16px;}
      .ld-avatar-image{display:block;width:100%;height:100%;object-fit:cover;border-radius:inherit;}
      .ld-avatar-button{width:48px;height:48px;padding:0;border:0;border-radius:14px;background:transparent;display:inline-flex;align-items:center;justify-content:center;flex:none;}
      .ld-avatar-button:hover .ld-avatar{filter:brightness(1.06);}
      .ld-avatar-picker{margin:4px 0 12px;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-2);}
      .ld-avatar-picker-title{margin:0 0 8px;font-size:12.5px;font-weight:650;}
      .ld-avatar-options{display:flex;flex-wrap:wrap;gap:6px;}
      .ld-avatar-option{width:38px;height:38px;padding:0;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);display:inline-flex;align-items:center;justify-content:center;color:var(--dsw-alias-label-primary);font-size:21px;line-height:1;}
      .ld-avatar-option:not(:disabled):hover{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-1));}
      .ld-avatar-option-selected{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 13%,var(--dsw-alias-bg-layer-1));}
      .ld-avatar-option-initials{font-size:12px;font-weight:700;letter-spacing:.02em;}
      .ld-avatar-upload-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:10px;}
      .ld-avatar-upload{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12.5px;font-weight:650;line-height:1;cursor:pointer;}
      .ld-avatar-upload:hover{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-1));}
      .ld-avatar-upload-selected{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 13%,var(--dsw-alias-bg-layer-1));}
      .ld-avatar-upload-disabled{opacity:.48;pointer-events:none;}
      .ld-avatar-upload:focus-within{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}
      .ld-avatar-crop-stage{display:flex;justify-content:center;align-items:center;margin:12px 0;padding:0 2px;}
      .ld-avatar-crop-image{position:relative;max-width:100%;margin:0 auto;overflow:hidden;border-radius:10px;background:var(--dsw-alias-bg-base);line-height:0;user-select:none;touch-action:none;box-shadow:0 0 0 1px var(--dsw-alias-border-l1);}
      .ld-avatar-crop-image>img{display:block;width:100%;height:100%;pointer-events:none;user-select:none;-webkit-user-drag:none;}
      .ld-avatar-crop-box{position:absolute;z-index:2;box-sizing:border-box;border:2px solid var(--dsw-alias-bg-base);border-radius:4px;box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-label-primary) 55%,transparent),0 0 0 2000px color-mix(in srgb,var(--dsw-alias-bg-base) 65%,transparent);cursor:move;touch-action:none;}
      .ld-avatar-crop-grid{position:absolute;background:color-mix(in srgb,var(--dsw-alias-bg-base) 60%,transparent);pointer-events:none;}
      .ld-avatar-crop-grid-v{top:0;bottom:0;width:1px;}
      .ld-avatar-crop-grid-h{left:0;right:0;height:1px;}
      .ld-avatar-crop-handle{position:absolute;z-index:3;width:16px;height:16px;border-radius:50%;border:2px solid var(--dsw-alias-bg-base);background:var(--dsw-alias-brand-primary);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-label-primary) 45%,transparent);touch-action:none;box-sizing:border-box;}
      .ld-avatar-crop-handle-nw{left:2px;top:2px;cursor:nwse-resize;}
      .ld-avatar-crop-handle-ne{right:2px;top:2px;cursor:nesw-resize;}
      .ld-avatar-crop-handle-sw{left:2px;bottom:2px;cursor:nesw-resize;}
      .ld-avatar-crop-handle-se{right:2px;bottom:2px;cursor:nwse-resize;}
      .ld-avatar-crop-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px;}
      .ld-avatar-picker-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px;}
      .ld-avatar-hint{font-size:11.5px;color:var(--dsw-alias-label-secondary);line-height:1.5;}
      .ld-warnings{display:flex;flex-direction:column;gap:8px;}
      .ld-warning{display:flex;gap:9px;align-items:flex-start;padding:10px 12px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 34%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,var(--dsw-alias-bg-layer-1));border-radius:11px;color:var(--dsw-alias-label-primary);font-size:12.5px;line-height:1.55;}
      .ld-warning>.ld-icon{margin-top:2px;color:var(--dsw-alias-state-warn-primary);}
      .ld-warning p{margin:0;min-width:0;overflow-wrap:anywhere;}
      .ld-access{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 48%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 6%,var(--dsw-alias-bg-layer-1));}
      .ld-access-blocked{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 42%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 5%,var(--dsw-alias-bg-layer-1));}
      .ld-access-head{display:flex;align-items:flex-start;gap:12px;min-width:0;}
      .ld-access-icon{width:38px;height:38px;border-radius:11px;flex:none;display:inline-flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 15%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-state-warn-primary);}
      .ld-access-blocked .ld-access-icon{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 14%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-state-error-primary);}
      .ld-access-body{min-width:0;flex:1;}
      .ld-access-copy{margin:5px 0 0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.65;max-width:880px;overflow-wrap:anywhere;}
      .ld-access-steps{margin:12px 0 0;padding-left:20px;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:1.8;}
      .ld-access-steps li::marker{color:var(--dsw-alias-brand-primary);font-weight:700;}
      .ld-access-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;align-items:center;}
      .ld-notice{position:sticky;top:calc(var(--dsh-frame-top-clearance,0px) + 10px);z-index:6;display:flex;align-items:flex-start;gap:9px;padding:10px 12px;border-radius:11px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-overlay);box-shadow:0 6px 22px color-mix(in srgb,var(--dsw-alias-label-primary) 12%,transparent);font-size:13px;line-height:1.5;}
      .ld-notice>.ld-icon{margin-top:2px;}
      .ld-notice-success{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 38%,var(--dsw-alias-border-l1));}
      .ld-notice-success>.ld-icon{color:var(--dsw-alias-state-success-primary);}
      .ld-notice-error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 42%,var(--dsw-alias-border-l1));}
      .ld-notice-error>.ld-icon{color:var(--dsw-alias-state-error-primary);}
      .ld-notice-info>.ld-icon{color:var(--dsw-alias-brand-primary);}
      .ld-notice-text{flex:1;min-width:0;overflow-wrap:anywhere;}
      .ld-notice-close{width:24px;height:24px;padding:0;border:none;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;flex:none;margin:-2px -3px 0 0;}
      .ld-notice-close:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);}
      .ld-peers{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;}
      .ld-peer{display:flex;align-items:center;gap:11px;min-width:0;text-align:left;font:inherit;color:inherit;padding:12px 13px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:13px;transition:border-color .14s ease,background-color .14s ease;}
      .ld-peer:hover{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);}
      .ld-peer-selected{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-1));}
      .ld-peer-body{display:flex;flex-direction:column;min-width:0;gap:2px;flex:1;}
      .ld-peer-name-row{display:flex;align-items:center;gap:6px;min-width:0;}
      .ld-peer-name{font-size:13.5px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .ld-recent-pill{display:inline-flex;align-items:center;height:17px;padding:0 5px;border-radius:999px;flex:none;font-size:9.5px;font-weight:700;line-height:1;color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 12%,var(--dsw-alias-bg-layer-2));}
      .ld-peer-meta{display:flex;align-items:center;gap:6px;color:var(--dsw-alias-label-secondary);font-size:11.5px;}
      .ld-peer-check{width:20px;height:20px;border-radius:999px;flex:none;display:inline-flex;align-items:center;justify-content:center;}
      .ld-peer-selected .ld-peer-check{background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);}
      .ld-peer-selected .ld-avatar{background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);}
      .ld-empty{display:flex;align-items:center;gap:20px;border:1px dashed var(--dsw-alias-border-l2);border-radius:15px;padding:20px 22px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 70%,transparent);}
      .ld-radar{width:112px;height:82px;flex:none;color:var(--dsw-alias-brand-primary);opacity:.82;}
      .ld-empty-copy{max-width:590px;}
      .ld-workspace{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-areas:"send receive" "outbox receive";gap:18px;align-items:start;}
      .ld-send{grid-area:send;}
      .ld-workspace-receive{grid-area:receive;display:flex;flex-direction:column;gap:18px;min-width:0;}
      .ld-receive-top{display:flex;flex-direction:column;gap:12px;min-width:0;}
      .ld-outbox{grid-area:outbox;}
      .ld-inbox{min-width:0;}
      .ld-tabs{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:10px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);flex:none;}
      .ld-tab{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border:none;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12.5px;font-weight:600;}
      .ld-tab-active{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px color-mix(in srgb,var(--dsw-alias-label-primary) 10%,transparent);}
      .ld-tab-panel{display:flex;flex-direction:column;gap:10px;}
      .ld-field-foot{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap;}
      .ld-field-foot .ld-sub{margin:0;max-width:520px;}
      .ld-counter{flex:none;color:var(--dsw-alias-label-secondary);font-size:11.5px;font-variant-numeric:tabular-nums;padding-top:2px;}
      .ld-counter-over{color:var(--dsw-alias-state-error-primary);}
      .ld-actions{display:flex;gap:8px;align-items:center;justify-content:flex-end;flex-wrap:wrap;}
      .ld-actions-nowrap{flex-wrap:nowrap;}
      .ld-drop{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:5px;min-height:150px;border:1.5px dashed var(--dsw-alias-border-l2);border-radius:13px;padding:18px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 65%,transparent);color:var(--dsw-alias-label-secondary);cursor:pointer;transition:border-color .14s ease,background-color .14s ease;}
      .ld-drop:hover,.ld-dragover{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 7%,var(--dsw-alias-bg-layer-2));}
      .ld-drop:focus-within{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}
      .ld-drop strong{font-size:13.5px;color:var(--dsw-alias-label-primary);}
      .ld-drop>.ld-icon{color:var(--dsw-alias-brand-primary);}
      .ld-file-card{display:flex;align-items:center;gap:11px;padding:11px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-2);min-width:0;}
      .ld-file-glyph{width:38px;height:38px;border-radius:10px;flex:none;display:inline-flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 13%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary);}
      .ld-file-glyph-sm{width:32px;height:32px;border-radius:9px;}
      .ld-file-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;}
      .ld-file-info strong{font-size:13px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .ld-file-info>span{font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;}
      .ld-file-info>.ld-file-error{color:var(--dsw-alias-state-error-primary);font-weight:600;}
      .ld-quiet{display:flex;align-items:center;gap:8px;padding:8px 0 2px;color:var(--dsw-alias-label-secondary);font-size:12.5px;}
      .ld-quiet>.ld-icon{opacity:.72;}
      .ld-requests{display:flex;flex-direction:column;gap:10px;}
      .ld-request{border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-brand-primary) 5%,var(--dsw-alias-bg-layer-1));border-radius:13px;padding:12px;}
      .ld-request-head{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap;}
      .ld-request-from{font-size:12px;font-weight:600;min-width:0;overflow-wrap:anywhere;}
      .ld-request-head .ld-time{margin-left:auto;}
      .ld-kind{display:inline-flex;align-items:center;gap:4px;height:21px;padding:0 7px;border-radius:999px;font-size:10.5px;font-weight:700;line-height:1;flex:none;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-brand-primary);}
      .ld-pending-text{margin-top:9px;padding:10px 11px;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:10px;font-size:13px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere;max-height:160px;overflow-y:auto;}
      .ld-file-brief{display:flex;align-items:center;gap:10px;margin-top:9px;min-width:0;}
      .ld-request-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px;}
      .ld-expiry{font-size:11.5px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;}
      .ld-progress{height:7px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);overflow:hidden;margin-top:8px;}
      .ld-progress-fill{display:block;height:100%;border-radius:inherit;background:var(--dsw-alias-brand-primary);transition:width .2s ease;}
      .ld-active{display:flex;flex-direction:column;gap:3px;padding:10px 0;}
      .ld-active+.ld-active{border-top:1px solid var(--dsw-alias-border-l1);}
      .ld-progress-meta{font-size:11.5px;color:var(--dsw-alias-label-secondary);margin-top:8px;}
      .ld-failures{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 28%,var(--dsw-alias-border-l1));}
      .ld-failure{display:flex;align-items:flex-start;gap:8px;padding:8px 0;}
      .ld-failure+.ld-failure{border-top:1px solid var(--dsw-alias-border-l1);}
      .ld-failure>.ld-icon{color:var(--dsw-alias-state-error-primary);margin-top:2px;}
      .ld-failure strong{font-size:12.5px;overflow-wrap:anywhere;}
      .ld-failure p{margin:2px 0 0;font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;}
      .ld-event{display:flex;align-items:flex-start;gap:8px;padding:7px 0;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary);}
      .ld-event+.ld-event{border-top:1px solid var(--dsw-alias-border-l1);}
      .ld-event>.ld-icon{margin-top:2px;flex:none;}
      .ld-event span{min-width:0;overflow-wrap:anywhere;}
      .ld-received{display:flex;flex-direction:column;gap:9px;}
      .ld-received-item{padding:11px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);min-width:0;}
      .ld-received-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
      .ld-received-meta{font-size:11.5px;color:var(--dsw-alias-label-secondary);min-width:0;overflow-wrap:anywhere;}
      .ld-received-actions{display:flex;align-items:center;gap:4px;flex:none;margin-left:auto;}
      .ld-received-text{margin-top:8px;font-size:13px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;max-height:220px;overflow-y:auto;}
      .ld-file-item{display:flex;align-items:center;gap:10px;margin-top:8px;}
      .ld-saved-path{display:block;max-width:100%;margin-top:4px;padding:5px 7px;border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:10.5px;line-height:1.45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
      .ld-outbox-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px;}
      .ld-out-item{min-width:0;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);}
      .ld-out-head{display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0;}
      .ld-out-peer{font-size:11.5px;color:var(--dsw-alias-label-secondary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1 1 72px;}
      .ld-out-name{margin-top:8px;font-size:12.5px;min-width:0;}
      .ld-out-name strong{font-size:12.5px;font-weight:600;overflow-wrap:anywhere;}
      .ld-out-file{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap;}
      .ld-out-preview{display:block;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .ld-size{color:var(--dsw-alias-label-secondary);font-size:11px;flex:none;}
      .ld-out-foot{display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:9px;}
      .ld-out-status{font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;line-height:1.45;min-width:0;}
      .ld-status-err{color:var(--dsw-alias-state-error-primary);}
      .ld-page-center{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:32px;text-align:center;}
      .ld-page-center h2{margin:2px 0 0;font-size:18px;}
      .ld-page-center p{max-width:540px;margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.6;overflow-wrap:anywhere;}
      .ld-page-center>.ld-icon{color:var(--dsw-alias-state-error-primary);}
      .ld-spinner{display:inline-block;flex:none;width:14px;height:14px;border:2px solid color-mix(in srgb,currentColor 28%,transparent);border-top-color:currentColor;border-radius:999px;animation:ld-spin .75s linear infinite;}
      .ld-spinner-lg{width:22px;height:22px;border-width:2.5px;color:var(--dsw-alias-brand-primary);}
      .ld-footer-note{display:flex;align-items:flex-start;justify-content:center;gap:7px;margin:2px auto 0;max-width:880px;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.6;text-align:center;}
      .ld-footer-note>.ld-icon{margin-top:2px;}
      .ld-presence{display:flex;align-items:center;gap:8px;flex:none;align-self:flex-end;}
      .ld-presence-label{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary);white-space:nowrap;}
      .ld-presence-label-on{color:var(--dsw-alias-state-success-primary);}
      .ld-switch{position:relative;display:inline-flex;align-items:center;width:44px;height:24px;padding:2px;border:0;border-radius:999px;background:var(--dsw-alias-border-l2);cursor:pointer;flex:none;transition:background-color .16s ease;}
      .ld-switch-on{background:var(--dsw-alias-state-success-primary);}
      .ld-switch-knob{display:block;width:20px;height:20px;border-radius:50%;background:var(--dsw-alias-bg-base);box-shadow:0 1px 3px rgba(0,0,0,.24);transform:translateX(0);transition:transform .16s ease;}
      .ld-switch-on .ld-switch-knob{transform:translateX(20px);}
      .ld-offline-banner{display:flex;align-items:flex-start;gap:10px;padding:12px 14px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 35%,var(--dsw-alias-border-l1));border-radius:14px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 9%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);}
      .ld-offline-banner>.ld-icon{margin-top:2px;color:var(--dsw-alias-state-warn-primary);}
      .ld-offline-banner strong{display:block;font-size:13px;font-weight:650;line-height:1.4;}
      .ld-offline-banner p{margin:3px 0 0;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:1.55;}
      .ld-panel-body{display:flex;flex-direction:column;gap:18px;min-height:0;}
      .ld-panel-body-offline{opacity:.55;pointer-events:none;user-select:none;}
      .ld-refresh{padding-top:0;padding-bottom:0;}
      .ld-refresh-summary{display:flex;align-items:center;gap:8px;padding:14px 0;cursor:pointer;list-style:none;font-size:13px;font-weight:650;color:var(--dsw-alias-label-primary);}
      .ld-refresh-summary::-webkit-details-marker{display:none;}
      .ld-refresh-summary::before{content:'▸';display:inline-block;width:10px;color:var(--dsw-alias-label-secondary);transition:transform .14s ease;}
      .ld-refresh[open]>.ld-refresh-summary::before{transform:rotate(90deg);}
      .ld-refresh-form{display:flex;flex-direction:column;gap:12px;padding-bottom:16px;}
      .ld-refresh-form>.ld-sub{margin:0;}
      .ld-refresh-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;}
      .ld-refresh-field{display:flex;flex-direction:column;gap:6px;font-size:12.5px;color:var(--dsw-alias-label-secondary);}
      .ld-refresh-field .ld-input{flex:none;width:100%;max-width:none;height:32px;}
      .ld-cache-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;}
      .ld-cache-stat{min-width:0;display:flex;flex-direction:column;gap:4px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-2);}
      .ld-cache-stat-label{color:var(--dsw-alias-label-secondary);font-size:11.5px;font-weight:600;}
      .ld-cache-stat-value{color:var(--dsw-alias-label-primary);font-size:12.5px;font-weight:650;line-height:1.5;overflow-wrap:anywhere;}
      .ld-cache-paths{display:flex;flex-direction:column;gap:5px;margin-top:12px;}
      .ld-cache-path{display:flex;align-items:center;gap:6px;min-width:0;}
      .ld-cache-path-label{flex:none;color:var(--dsw-alias-label-secondary);font-size:11.5px;font-weight:600;}
      .ld-cache-path code{flex:1;min-width:0;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.55;overflow-wrap:anywhere;}
      .ld-cache-error{display:flex;align-items:flex-start;gap:7px;margin:10px 0 0;padding:9px 11px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,var(--dsw-alias-border-l1));border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 7%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:1.5;}
      .ld-cache-error>.ld-icon{margin-top:2px;}
      .ld-cache-actions{margin-top:12px;}
      .ld-cache-result,.ld-cache-confirm{margin-top:12px;padding:11px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-2);}
      .ld-cache-result-head{display:flex;align-items:center;gap:6px;margin-bottom:4px;color:var(--dsw-alias-state-success-primary);font-size:12px;font-weight:650;}
      .ld-cache-confirm{display:flex;flex-direction:column;gap:5px;border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 34%,var(--dsw-alias-border-l1));}
      .ld-cache-confirm strong{font-size:12.5px;font-weight:650;overflow-wrap:anywhere;}
      .ld-cache-confirm p{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.55;}
      .ld-cache-confirm .ld-cache-confirm-counts{color:var(--dsw-alias-label-primary);font-weight:600;}
      .ld-cache-confirm .ld-actions{margin-top:5px;}
      .ld-visually-hidden{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important;}
      @keyframes ld-spin{to{transform:rotate(360deg)}}
      @container (max-width:860px){
        .ld-workspace{grid-template-columns:minmax(0,1fr);grid-template-areas:"send" "receive" "outbox";}
        .ld-pending-empty{display:none;}
      }
      @container (max-width:560px){
        .ld-shell{padding-left:14px;padding-right:14px;padding-top:calc(var(--dsh-frame-top-clearance,0px) + 18px);gap:15px;}
        .ld-panel-body{gap:15px;}
        .ld-card{padding:15px;border-radius:14px;}
        .ld-card-head,.ld-section-head{flex-wrap:wrap;}
        .ld-empty{align-items:flex-start;flex-direction:column;gap:12px;padding:17px;}
        .ld-radar{width:94px;height:69px;}
        .ld-self{gap:11px;}
        .ld-avatar-lg{width:42px;height:42px;border-radius:12px;font-size:13px;}
        .ld-avatar-lg.ld-avatar-emoji{font-size:24px;}
        .ld-avatar-button{width:42px;height:42px;border-radius:12px;}
        .ld-peers{grid-template-columns:minmax(0,1fr);}
        .ld-outbox-list{grid-template-columns:minmax(0,1fr);}
        .ld-actions-nowrap{flex-wrap:wrap;}
        .ld-file-item{flex-wrap:wrap;align-items:flex-start;}
      }
      @media (prefers-reduced-motion:reduce){
        .ld-btn,.ld-peer,.ld-drop,.ld-progress-fill,.ld-input,.ld-textarea{transition:none;}
        .ld-spinner{animation-duration:1.6s;}
      }
    `
export const BADGE_CSS = `
      .ld-nav-trailing{position:relative;display:inline-flex;align-items:center;justify-content:center;width:max-content;}
      .ld-nav-badge{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);font-size:10.5px;font-weight:750;line-height:1;font-variant-numeric:tabular-nums;}
      .ld-nav-badge-warn{background:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-bg-base);}
      .ld-nav-trailing-collapsed .ld-nav-badge{position:absolute;top:-7px;right:-9px;min-width:15px;height:15px;padding:0 3px;font-size:9px;box-shadow:0 0 0 2px var(--dsw-alias-bg-base);}
    `
export const INCOMING_CSS = `
      .ld-incoming-layer{position:fixed;top:calc(var(--dsh-frame-overlay-top,var(--dsh-frame-top-clearance,0px)) + 8px);left:0;right:0;z-index:40;display:flex;justify-content:center;box-sizing:border-box;padding:0 16px;pointer-events:none;}
      .ld-incoming-banner{pointer-events:auto;display:flex;align-items:center;gap:10px;min-width:0;max-width:100%;padding:10px 14px 10px 10px;border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 38%,var(--dsw-alias-border-l1));border-radius:14px;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);box-shadow:0 12px 34px color-mix(in srgb,var(--dsw-alias-label-primary) 20%,transparent),0 2px 7px color-mix(in srgb,var(--dsw-alias-label-primary) 10%,transparent);font:inherit;font-size:13.5px;line-height:1.4;text-align:left;cursor:pointer;animation:ld-incoming-slide .18s ease-out;}
      .ld-incoming-banner:hover{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 6%,var(--dsw-alias-bg-overlay));}
      .ld-incoming-banner:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}
      .ld-incoming-badge{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-brand-primary);flex:none;}
      .ld-incoming-banner .ld-icon{display:block;flex:none;}
      .ld-incoming-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:650;}
      .ld-incoming-cta{display:inline-flex;align-items:center;gap:4px;flex:none;margin-left:2px;color:var(--dsw-alias-brand-primary);font-size:12px;font-weight:650;white-space:nowrap;}
      @keyframes ld-incoming-slide{from{opacity:0;transform:translateY(-8px);}to{opacity:1;transform:translateY(0);}}
      @media (prefers-reduced-motion:reduce){.ld-incoming-banner{animation:none;}}
      @media (max-width:520px){.ld-incoming-open-label{display:none;}.ld-incoming-banner{gap:8px;padding-right:10px;}}
    `
