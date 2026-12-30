import { uiText } from './uiText.mjs';

export const PROTOCOL_VERSION = 1;
export const KEYSTORE_PASSWORD_KEY = 'fedlite_mobile_keystore_password';
export const SECURE_STORE_OPTIONS = { requireAuthentication: true };

export function isManagedSecretsAction(action) {
  return typeof action === 'string' && action.startsWith('managed_secrets_');
}

export function bridgeError(code) {
  switch (code) {
    case 'automation_failed':
    case 'automation_invalid':
    case 'automation_conflict':
    case 'automation_password':
    case 'automation_executable_missing':
    case 'automation_test_failed':
    case 'automation_test_required':
    case 'automation_busy':
      return uiText('mobile_' + code);
    case 'appearance_team_changed':
      return uiText('mobile_appearance_team_changed');
    case 'appearance_unknown_theme':
      return uiText('mobile_appearance_unknown_theme');
    case 'appearance_invalid_fonts':
      return uiText('mobile_appearance_invalid_fonts');
    case 'appearance_invalid_theme':
      return uiText('mobile_appearance_invalid_theme');
    case 'appearance_save_failed':
      return uiText('mobile_appearance_save_failed');
    case 'authentication_failed':
    case 'authentication_required':
      return uiText('mobile_lite_unlock_failed');
    case 'managed_secrets_invalid': return uiText('mobile_secrets_invalid');
    case 'managed_secrets_failed': return uiText('mobile_secrets_failed');
    case 'managed_secrets_team_changed': return uiText('mobile_secrets_team_changed');
    case 'keyring_exists':
      return uiText('mobile_lite_keyring_exists');
    case 'cannot_delete_last_agent':
      return uiText('cannot_delete_last_agent');
    case 'workspace_git_disabled': return uiText('mobile_workspace_git_disabled');
    case 'workspace_git_failed': return uiText('mobile_workspace_git_failed');
    case 'workspace_allowlist_invalid': return uiText('mobile_workspace_allowlist_invalid');
    case 'relay_missing': return uiText('mobile_relay_missing');
    case 'relay_identity_failed': return uiText('mobile_relay_identity_failed');
    case 'relay_refresh_failed': return uiText('mobile_relay_refresh_failed');
    case 'relay_publish_failed': return uiText('mobile_relay_publish_failed');
    case 'team_operation_failed': return uiText('mobile_team_operation_failed');
    case 'team_repo_missing': return uiText('mobile_team_repo_missing');
    case 'team_restore_failed': return uiText('mobile_team_restore_failed');
    case 'team_repo_public':
    case 'team_repo_unverified':
    case 'relay_repo_public':
    case 'relay_repo_unverified':
      return uiText(code);
    case 'team_token_required': return uiText('mobile_team_token_scope');
    case 'team_invalid_url': return uiText('mobile_team_invalid_url');
    case 'team_git_missing': return uiText('mobile_team_git_missing');
    case 'team_name_conflict': return uiText('team_name_conflict');
    case 'team_tag_collision': return uiText('mobile_team_tag_collision');
    case 'team_git_unmerged': return uiText('mobile_team_git_unmerged');
    case 'team_git_changed': return uiText('mobile_team_git_changed');
    case 'team_conflict': return uiText('mobile_team_conflict');
    case 'invalid_team': return uiText('mobile_invalid_team');
    case 'team_folder_changed':
    case 'team_move_failed': return uiText(code);
    case 'team_folder_unavailable': return uiText('mobile_team_folder_unavailable');
    case 'team_folder_registered': return uiText('mobile_team_folder_registered');
    case 'save_team_failed': return uiText('mobile_save_team_failed');
    case 'active_team':
      return uiText('mobile_lite_unregister_active_team');
    case 'oauth_in_progress':
      return uiText('mobile_lite_oauth_in_progress');
    case 'engine_in_use':
      return uiText('mobile_lite_engine_in_use');
    case 'unknown_agent':
      return uiText('mobile_lite_unknown_agent');
    case 'ide_git_missing': return uiText('mobile_git_missing');
    case 'ide_git_open_failed': return uiText('mobile_git_open_failed');
    case 'ide_git_init_failed': return uiText('mobile_git_init_failed');
    case 'ide_git_status_failed': return uiText('mobile_git_status_failed');
    case 'ide_git_diff_failed': return uiText('mobile_git_diff_failed');
    case 'ide_git_outside_workspace': return uiText('mobile_git_outside_workspace');
    case 'ide_git_untrusted': return uiText('mobile_git_untrusted');
    case 'ide_git_unlaunchable': return uiText('mobile_git_unlaunchable');
    case 'ide_git_permission': return uiText('mobile_git_permission');
    case 'ide_git_config': return uiText('mobile_git_config');
    case 'ide_git_worktree_required': return uiText('mobile_git_worktree_required');
    case 'ide_git_timeout': return uiText('mobile_git_timeout');
    case 'ide_git_author_required': return uiText('mobile_git_author_required');
    case 'ide_git_author_invalid': return uiText('mobile_git_author_invalid');
    case 'ide_git_author_save_failed': return uiText('mobile_git_author_save_failed');
    case 'ide_git_signing_failed': return uiText('mobile_git_signing_failed');
    case 'ide_git_nothing_staged': return uiText('mobile_git_nothing_staged');
    case 'ide_git_commit_conflicts': return uiText('mobile_git_commit_conflicts');
    case 'ide_git_index_locked': return uiText('mobile_git_index_locked');
    case 'ide_git_commit_failed': return uiText('mobile_git_commit_failed');
    case 'ide_git_failed': return uiText('mobile_git_failed');
    case 'ide_git_remote_failed': return uiText('mobile_git_remote_failed');
    case 'ide_git_credential_alert': return uiText('mobile_git_credential_alert');
    case 'steering_context_changed': return uiText('mobile_steering_changed');
    case 'invalid_research_settings': return uiText('mobile_research_invalid');
    case 'subagent_context_invalid': return uiText('mobile_subagent_context_invalid');
    case 'agent_in_use': return uiText('mobile_agent_in_use');
    case 'engine_busy':
      return uiText('mobile_lite_engine_in_use');
    case 'unknown_mcp_tool':
      return uiText('mobile_lite_mcp_tool_missing');
    case 'invalid_ui_language':
      return uiText('mobile_lite_language_invalid');
    case 'terminal_session_closed':
      return uiText('mobile_lite_terminal_exited');
    case 'terminal_open_failed':
      return uiText('mobile_lite_terminal_open_failed');
    case 'terminal_input_busy':
      return uiText('mobile_lite_terminal_input_busy');
    case 'terminal_input_too_large':
      return uiText('mobile_lite_terminal_input_large');
    case 'invalid_terminal_input':
      return uiText('mobile_lite_terminal_input_invalid');
    case 'invalid_terminal_size':
    case 'terminal_resize_failed':
      return uiText('mobile_lite_terminal_resize_failed');
    case 'save_settings_failed':
    case 'invalid_settings':
      return uiText('mobile_lite_settings_save_failed');
    case 'session_load_failed':
      return uiText('mobile_lite_session_load_failed');
    case 'mcp_setup_scope':
    case 'mcp_setup_invalid':
    case 'mcp_setup_notes_only':
    case 'mcp_setup_draft_failed':
    case 'mcp_setup_merge_failed':
      return uiText('mobile_' + code);
    case 'mcp_config_failed':
    case 'mcp_init_failed':
      return uiText('mobile_lite_mcp_config_failed');
    case 'invalid_workspace':
    case 'workspace_failed':
      return uiText('mobile_lite_workspace_failed');
    case 'share_file_failed':
      return uiText('mobile_ide_share_failed');
    case 'ide_zip_failed': return uiText('mobile_ide_zip_failed');
    case 'ide_zip_exists': return uiText('mobile_ide_zip_exists');
    case 'attachment_failed':
      return uiText('mobile_lite_attachment_failed');
    case 'agent_rename_unsupported':
      return uiText('mobile_lite_agent_rename_unsupported');
    case 'delete_agent_failed': return uiText('mobile_delete_agent_failed');
    case 'save_agent_failed':
    case 'invalid_agent':
      return uiText('mobile_lite_check_agent_connection');
    case 'unknown_action':
      return uiText('mobile_lite_action_unavailable');
    case 'embedding_key_failed': return uiText('mobile_embedding_key_failed');
    case 'invalid_embedding_url': return uiText('mobile_embedding_invalid_url');
    case 'invalid_embedding_provider': return uiText('embedding_provider_must_be_disabled_auto_local');
    case 'embedding_local_required': return uiText('mobile_embedding_local_required');
    case 'embedding_canceled': return uiText('mobile_embedding_canceled');
    case 'embedding_download_failed': return uiText('mobile_embedding_download_failed');
    case 'embedding_prepare_failed': return uiText('mobile_embedding_prepare_failed');
    case 'compress_failed': return uiText('mobile_compress_failed');
    case 'reindex_not_ready':
      return uiText('mobile_timer_reindex_not_ready');
    case 'ide_settings_failed':
      return uiText('mobile_ide_settings_failed');
    case 'ide_workspace_changed':
      return uiText('mobile_ide_workspace_changed');
    case 'ide_limit_exceeded':
      return uiText('mobile_ide_limit_exceeded');
    case 'ide_limits_usage':
      return uiText('mobile_ide_limits_usage');
    case 'ide_file_unsupported':
      return uiText('mobile_ide_file_unsupported');
    case 'ide_open_failed':
      return uiText('mobile_ide_open_failed');
    case 'ide_file_conflict':
      return uiText('mobile_ide_file_conflict');
    case 'ide_save_failed':
      return uiText('mobile_ide_save_failed');
    case 'ide_run_failed':
      return uiText('mobile_ide_run_failed');
    case 'ide_no_runner':
      return uiText('mobile_ide_no_runner');
    case 'ide_run_limit':
      return uiText('mobile_ide_run_limit');
    case 'ide_copy_failed':
      return uiText('mobile_ide_copy_failed');
    case 'ide_transfer_failed':
    case 'ide_transfer_exists':
    case 'ide_transfer_inside_source':
      return uiText('mobile_' + code);
    default:
      return uiText('mobile_lite_action_failed');
  }
}

function describeMemory(message) {
  const memorySection = (title, messages, empty) => [
    title,
    messages?.length
      ? messages.map(item => item.subject
        ? uiText('mobile_lite_memory_record', { id: item.id, subject: item.subject, content: item.content })
        : uiText('mobile_lite_memory_record_plain', { id: item.id, content: item.content })).join('\n\n')
      : empty,
  ].join('\n');
  const skills = message.skills?.length ? message.skills.join('\n') : uiText('mobile_lite_no_skills');
  const sections = message.is_nomem ? [] : [
    memorySection(uiText('mobile_lite_memory_facts'), message.facts, uiText('mobile_lite_memory_no_facts')),
    memorySection(uiText('mobile_lite_memory_preferences'), message.preferences, uiText('mobile_lite_memory_no_preferences')),
    [uiText('mobile_lite_memory_quagmires'), message.quagmires || uiText('mobile_lite_memory_no_quagmires')].join('\n'),
  ];
  const embedding = message.embedding;
  if (embedding) sections.push([
    uiText('mobile_embedding_status', embedding),
    uiText(embedding.ready ? 'mobile_embedding_indexed' : 'mobile_embedding_not_configured', embedding),
  ].join('\n'));
  sections.push([uiText('mobile_lite_skills'), skills].join('\n'));
  return sections.join('\n\n');
}

export function requestForWebView(message) {
  const { action } = message;
  if (isManagedSecretsAction(action)) return null;
  switch (action) {
    case 'get_agent_data':
      return { action: 'get_agent', name: message.name };
    case 'patch_agent_settings':
    case 'save_agent_data':
      return { action, agent: message.fields, is_new: message.is_new, old_name: message.old_name };
    case 'tool_response':
      return {
        action, call_id: message.call_id, approved: message.approved === true,
        text: typeof message.response === 'string' ? message.response : '',
        operation: message.operation,
      };
    case 'get_mcp_config':
    case 'save_mcp_config':
    case 'query_mcp_tools':
    case 'prepare_mcp_import':
    case 'draft_mcp_import':
    case 'apply_mcp_import':
    case 'dispatch_policy_save':
    case 'save_schedule':
    case 'delete_schedule':
    case 'keyring_unlock':
    case 'keyring_generate':
    case 'keyring_initialize':
    case 'keyring_reset':
    case 'get_embedding_key_status':
    case 'save_embedding_key':
    case 'voice_set_enabled':
    case 'cycle_mode':
      return null;
    case 'set_mode':
      return ['PLAN', 'INTERMEDIATE'].includes(message.mode) ? { action, mode: message.mode } : null;
    default: {
      const { password, secret, id, ...request } = message;
      return typeof action === 'string' ? request : null;
    }
  }
}

export function webEvents(message) {
  if (message.type === 'response') {
    const { ok } = message;
    const action = message.action === 'keyring_unlock' && message.resumed_chat ? 'load_session' : message.action;
    if (action === 'background_activity') return [{ ...message, type: 'background_activity' }];
    if (action === 'keyring_generate' || isManagedSecretsAction(action)) return [];
    if (['get_mcp_config', 'save_mcp_config', 'query_mcp_tools', 'prepare_mcp_import', 'draft_mcp_import', 'apply_mcp_import'].includes(action)) return [];
    const error = ok ? '' : bridgeError(message.code);
    if (/^(contractor_|contractors_list|dispatch_policy_|schedule_tools|(?:get|save|delete)_schedules?$|background_(?:sessions|send)$)/.test(action || '')) {
      return [{ ...message, type: 'automation_reply', error }];
    }
    if (['appearance_download_font', 'ide_git'].includes(action) && message.pending) return [];
    if (action?.startsWith('appearance_')) return [{ ...message, type: 'appearance_reply', error }];
    if (['team_operation','get_turn_status'].includes(action) && message.decision_id) {
      return [{ type: 'team_git_result', decision_id: message.decision_id, error }, ...statusEvents(message.status, false)];
    }
    if (action === 'ide_git') {
      const { detail, ...safe } = message;
      return [{ ...safe, type: 'ide_response', error }];
    }
    if (action?.startsWith('ide_')) return [{ ...message, type: 'ide_response', error }];
    if (action === 'chat_media') return [{
      type: 'chat_media_data', value: message.value, ok, data: message.data,
      detail: message.detail, total: message.total, width: message.width, height: message.height,
    }];
    switch (action) {
      case 'save_agent_data':
        return [
          { type: 'agent_save_status', status: ok ? 'success' : 'failed', error },
          ...(ok ? statusEvents(message.status, true) : []),
        ];
      case 'patch_agent_settings':
        return ok ? [
          { type: 'log', content: uiText('mobile_lite_agent_settings_saved') },
          ...statusEvents(message.status, true),
        ] : [{ type: 'log', content: error }];
      case 'video_settings':
        return [...(ok ? [{ type: 'video_frame_count', frames: message.frames }] : []), { type: 'notice', content: ok ? uiText('mobile_video_frames_current', { count: message.frames }) :
          uiText(message.code === 'video_frames_invalid' ? 'mobile_video_frames_usage' : 'mobile_lite_action_failed',
            { count: message.max_frames }) }];
      case 'get_agent':
        return ok ? [{ type: 'agent_data', data: message.agent, all_tools: message.tools, tool_permissions: message.tool_permissions, mcp_tools: message.mcp_tools, active_skills: message.active_skills }] : [{ type: 'log', content: error }];
      case 'get_mcp_commands':
        return ok ? [{ type: 'mcp_commands', tools: message.tools, servers: message.servers }] : [];
      case 'mcp_command':
        return [{ type: 'notice', content: ok ? uiText('mobile_lite_mcp_updated') : error }];
      case 'get_inner_life':
        return ok ? [{ type: 'inner_life_data', data: message.data }] : [{ type: 'inner_life_error', error, value: message.value }];
      case 'save_global_settings':
        return [{ type: 'global_settings_saved', ok, data: message.data, error }];
      case 'get_tool_output':
        return [{ type: 'tool_output_data', value: message.value, content: message.content, media: message.media, preview_text: message.preview_text }];
      case 'save_embedding_key':
        return [{ type: 'notice', content: ok ? uiText('mobile_embedding_key_saved') : error }];
      case 'get_memory':
        return ok ? [{ type: 'command_output', title: uiText('mobile_lite_memory'), content: describeMemory(message) }]
          : [{ type: 'notice', content: error }];
      case 'get_skills': {
        if (!ok) return [{ type: 'notice', content: error }];
        const sections = [
          ['mobile_skills_active', message.active_skills],
          ['mobile_skills_passive', message.skills],
        ].filter(([, names]) => names?.length)
          .map(([heading, names]) => [uiText(heading), ...names].join('\n'));
        return [{ type: 'command_output', title: uiText('mobile_lite_skill_library', { agent: message.agent }),
          content: sections.join('\n\n') || uiText('mobile_lite_no_skills') }];
      }
      case 'list_mcp_tools':
      case 'reload_mcp':
        return ok ? [{ type: 'command_output', title: uiText('mobile_lite_mcp'), content: message.content }]
          : [{ type: 'notice', content: error }];
      case 'set_ui_language':
        return ok ? [{ type: 'global_settings_data', data: message.data }] : [{ type: 'notice', content: error }];
      case 'terminal_open':
      case 'terminal_write':
      case 'terminal_resize':
      case 'terminal_close':
        return [{ type: 'terminal_action_result', action, ok, session_id: message.session_id, error }];
      case 'get_global_settings':
        return ok ? [{ type: 'global_settings_data', data: message.data }] : [{ type: 'log', content: error }];
      case 'get_sessions':
        return ok ? [{ type: 'sessions_list_data', sessions: message.sessions }] : [{ type: 'log', content: error }];
      case 'workspace_allowlist':
        return [{ type: 'notice', content: ok ? message.rules : error }];
      case 'check_team_folder':
        return [{type:'team_folder_review', value:message.value, mode:message.folder_mode, from:message.source_path, to:message.path, error}];
      case 'check_team_access':
        return [{type:'team_access', value:message.value, error, code:message.code}];
      case 'edit_team':
      case 'team_operation':
      case 'restore_team':
      case 'get_teams':
      case 'save_team':
      case 'delete_team':
        return [
          ...(ok && message.cleared ? [{ type: 'clear_chat', is_nomem: message.status.is_nomem },
            ...statusEvents(message.status, true)] : ok ? statusEvents(message.status, false) : []),
          { type: 'teams_data', action, operation: message.operation, value: message.value, teams: message.teams,
            editing_team: message.editing_team, activated: ok && message.cleared, access_error: ['team_token_required','team_repo_public','team_repo_unverified','relay_repo_public','relay_repo_unverified'].includes(message.code), git_missing: message.code === 'team_git_missing', error },
        ];
      case 'get_suggestions':
        return [{ type: 'suggestions', matches: message.matches || [], prefix: message.prefix, value: message.value }];
      case 'get_current_chat':
      case 'load_session':
        return ok ? [
          { type: 'clear_chat', is_nomem: message.status.is_nomem },
          { type: 'media_workspace', workspace: message.status.workspace },
          ...(message.messages || []).map(entry => ({ type: 'message_block', ...entry, is_markdown: true, silent: true })),
          ...statusEvents(message.status, true),
          ...(message.resume_failed ? [{ type: 'notice', content: uiText('mobile_lite_session_load_failed') }] : []),
        ] : [{ type: 'log', content: error }];
      default: {
        const completion = action === 'switch_team' ? { team_switch_complete: true } : {};
        if (!ok) return [{ type: 'notice', content: error, ...completion }];
        const cleared = action === 'clear_all' || message.cleared;
        return [
          ...(cleared ? [{ type: 'clear_chat', is_nomem: message.status.is_nomem, ...completion }] : []),
          ...statusEvents(message.status, cleared || ['get_status', 'keyring_reset', 'keyring_unlock', 'keyring_initialize', 'select_agent', 'delete_agent', 'switch_team'].includes(action)),
        ];
      }
    }
  }
  switch (message.type) {
    case 'turn_start':
    case 'turn_end':
      return [{ ...message, type: 'spinner', show: message.type === 'turn_start' }];
    case 'ai_start':
      return [{ type: 'mount_ai_box', agent_name: message.agent, color: message.color }];
    case 'ai_delta':
      return [{ type: 'update_ai_box', agent: message.agent, content: message.content }];
    case 'oauth_prompt': {
      const code = message.user_code;
      const instructions = code ? uiText('mobile_lite_oauth_code', { code })
        : uiText('mobile_please_complete_sign_in_in_your_browser');
      return [message.in_chat
        ? { type: code ? 'oauth_code' : 'oauth_browser', url: message.url, message: instructions }
        : { type: 'chatgpt_oauth_status', status: 'pending', url: message.url, message: instructions }];
    }
    case 'oauth_result':
      if (message.in_chat) return [{ type: 'oauth_chat_result', ok: message.ok, content: message.ok
        ? uiText('mobile_authenticated_with_chatgpt') : uiText('mobile_lite_oauth_failed') }];
      return [{ type: 'chatgpt_oauth_status', status: message.ok ? 'success' : 'failed',
        message: uiText(message.ok ? 'mobile_authenticated_with_chatgpt' : 'mobile_lite_oauth_failed') }];
    case 'clarification':
      return [{ ...message, type: 'confirm_tool', tool_name: 'get_user_clarification', agent_name: message.agent, arguments: { question: message.question, options: message.options } }];
    case 'confirm_tool':
      return [{ ...message, type: 'confirm_tool', agent_name: message.agent }];
    case 'confirm_team_dispatch':
      return [{ ...message, type: 'confirm_tool', agent_name: message.sender, tool_name: 'team_dispatch', arguments: { instruction: message.instruction, attachments: message.attachments } }];
    case 'embedding_download':
    case 'embedding_prepare':
      return [{ ...message, error: message.code ? bridgeError(message.code) : '' }];
    case 'error':
      if (message.code === 'compress_failed') return [{ type: 'notice', content: bridgeError(message.code) }];
      return [{ type: 'log', content: bridgeError(message.code) }];
    case 'warning':
      return [{ type: 'log', content: bridgeError(message.code) }];
    default:
      return [message];
  }
}

function statusEvents(status, includeInit) {
  if (!status) return [];
  return [
    ...(includeInit ? [{ type: 'init', ...status }] : []),
    { type: 'status_bar', ...status, cwd: status.workspace, agent: status.active_agent },
    ...(status.tool_policy_unavailable ? [{type:'notice', content:uiText('mobile_team_tools_unavailable', {agents:status.tool_policy_unavailable})}] : []),
  ];
}

// Schedule writes go through the platform's password dialog. Keep its input out of renderer requests.
export function scheduleAuthorization(message) {
  if (!message || !['save_schedule', 'delete_schedule', 'dispatch_policy_save'].includes(message.action) || typeof message.path !== 'string') return null;
  const { action, path, name, call_id, settings, revision } = message;
  if (action === 'dispatch_policy_save') {
    if (typeof name !== 'string' || typeof revision !== 'string' || !Array.isArray(settings?.tools) ||
        !settings.tools.every(tool => typeof tool === 'string')) return null;
    const summary = [name, uiText('mobile_automation_tools'), ...settings.tools,
      ...(settings.state?.memory ? [uiText('mobile_automation_memory')] : []),
      ...(settings.state?.affect ? [uiText('mobile_automation_affect')] : []),
    ].join('\n');
    return { request: { action, path, name, revision, settings, value: message.value }, summary, dispatch: true };
  }
  if (action === 'delete_schedule') {
    return typeof name === 'string' && name ? { request: { action, path, name }, summary: message.summary || name, deleting: true } : null;
  }
  if (!settings || typeof settings !== 'object' || !Array.isArray(settings.tools) ||
      !settings.tools.every(tool => typeof tool === 'string') ||
      !['agent_name', 'date_str', 'time_str', 'repeat', 'workspace', 'prompt'].every(key => typeof settings[key] === 'string')) return null;
  const summary = [
    settings.agent_name + ' · ' + settings.date_str + ' ' + settings.time_str + ' · ' + uiText('mobile_automation_' + settings.repeat),
    settings.workspace,
    settings.prompt,
    uiText('mobile_automation_tools'),
    ...settings.tools.map(tool => tool + (typeof settings.arguments?.[tool] === 'string' && settings.arguments[tool] ? ' · ' + settings.arguments[tool] : '')),
    ...(settings.automatic ? [uiText('mobile_automation_automatic')] : []),
    ...(settings.state?.memory ? [uiText('mobile_automation_memory')] : []),
    ...(settings.state?.affect ? [uiText('mobile_automation_affect')] : []),
  ].join('\n');
  return { request: { action, path, call_id, settings }, summary, deleting: false };
}
