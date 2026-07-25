import { NextRequest, NextResponse } from 'next/server';
import { universalLaunch, isOpenCommand, getKnownWebsites, getKnownApps, addCustomWebsite, addCustomApp } from '@/lib/universal-launcher';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, command, alias, url, macName, windowsName } = body;
    
    // Handle different actions
    switch (action) {
      case 'launch':
      case 'open': {
        if (!command) {
          return NextResponse.json({
            success: false,
            message: 'No command provided',
            voiceFeedback: 'What would you like me to open?'
          }, { status: 400 });
        }
        
        console.log(`🚀 Launcher API: Received command "${command}"`);
        const result = await universalLaunch(command);
        return NextResponse.json(result);
      }
      
      case 'check': {
        // Check if a command is an open command
        if (!command) {
          return NextResponse.json({ isOpenCommand: false });
        }
        return NextResponse.json({ isOpenCommand: isOpenCommand(command) });
      }
      
      case 'add-website': {
        // Add a custom website
        if (!alias || !url) {
          return NextResponse.json({
            success: false,
            message: 'Both alias and url are required'
          }, { status: 400 });
        }
        addCustomWebsite(alias, url);
        return NextResponse.json({
          success: true,
          message: `Added website: ${alias} -> ${url}`
        });
      }
      
      case 'add-app': {
        // Add a custom app
        if (!alias) {
          return NextResponse.json({
            success: false,
            message: 'Alias is required'
          }, { status: 400 });
        }
        addCustomApp(alias, macName || '', windowsName || '');
        return NextResponse.json({
          success: true,
          message: `Added app: ${alias}`
        });
      }
      
      case 'list-websites': {
        return NextResponse.json({
          success: true,
          websites: getKnownWebsites()
        });
      }
      
      case 'list-apps': {
        return NextResponse.json({
          success: true,
          apps: getKnownApps()
        });
      }
      
      default:
        return NextResponse.json({
          success: false,
          message: `Unknown action: ${action}. Use 'launch', 'check', 'add-website', 'add-app', 'list-websites', or 'list-apps'`
        }, { status: 400 });
    }
    
  } catch (error) {
    console.error('Launcher API error:', error);
    return NextResponse.json({
      success: false,
      message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      voiceFeedback: 'Sorry, something went wrong with the launcher'
    }, { status: 500 });
  }
}

// GET endpoint to list available websites and apps
export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'Universal Launcher API',
    endpoints: {
      'POST /api/launcher': {
        actions: {
          'launch': 'Launch a website or app. Body: { action: "launch", command: "open youtube" }',
          'check': 'Check if command is an open command. Body: { action: "check", command: "..." }',
          'add-website': 'Add custom website. Body: { action: "add-website", alias: "...", url: "..." }',
          'add-app': 'Add custom app. Body: { action: "add-app", alias: "...", macName: "...", windowsName: "..." }',
          'list-websites': 'List all known websites. Body: { action: "list-websites" }',
          'list-apps': 'List all known apps. Body: { action: "list-apps" }'
        }
      }
    },
    stats: {
      knownWebsites: Object.keys(getKnownWebsites()).length,
      knownApps: Object.keys(getKnownApps()).length
    }
  });
}
