import { NextRequest, NextResponse } from 'next/server';
import {
  saveMemory,
  searchMemory,
  getAllMemories,
  deleteMemory,
  clearAllMemories,
  getMemoryStats,
  processForMemory,
} from '@/lib/memory-system';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, text, query, id } = body;

    switch (action) {
      case 'save': {
        // Manually save a memory
        if (!text) {
          return NextResponse.json({
            success: false,
            message: 'Text is required to save a memory',
          }, { status: 400 });
        }
        
        const memory = await saveMemory(text);
        
        if (memory) {
          return NextResponse.json({
            success: true,
            message: `Memory saved: "${memory.fact}"`,
            memory,
          });
        } else {
          return NextResponse.json({
            success: false,
            message: 'Memory not saved (duplicate or too short)',
          });
        }
      }

      case 'search': {
        // Search for relevant memories
        if (!query) {
          return NextResponse.json({
            success: false,
            message: 'Query is required to search memories',
          }, { status: 400 });
        }
        
        const result = await searchMemory(query);
        
        return NextResponse.json({
          success: true,
          memories: result.memories,
          contextString: result.contextString,
          count: result.memories.length,
        });
      }

      case 'process': {
        // Process user input for automatic memory extraction
        if (!text) {
          return NextResponse.json({
            success: false,
            message: 'Text is required to process',
          }, { status: 400 });
        }
        
        const memory = await processForMemory(text);
        
        return NextResponse.json({
          success: true,
          saved: memory !== null,
          memory,
        });
      }

      case 'delete': {
        // Delete a specific memory
        if (!id) {
          return NextResponse.json({
            success: false,
            message: 'Memory ID is required to delete',
          }, { status: 400 });
        }
        
        const deleted = await deleteMemory(id);
        
        return NextResponse.json({
          success: deleted,
          message: deleted ? 'Memory deleted' : 'Memory not found',
        });
      }

      case 'clear': {
        // Clear all memories
        await clearAllMemories();
        
        return NextResponse.json({
          success: true,
          message: 'All memories cleared',
        });
      }

      case 'stats': {
        // Get memory statistics
        const stats = await getMemoryStats();
        
        return NextResponse.json({
          success: true,
          stats,
        });
      }

      default:
        return NextResponse.json({
          success: false,
          message: `Unknown action: ${action}. Use 'save', 'search', 'process', 'delete', 'clear', or 'stats'.`,
        }, { status: 400 });
    }
  } catch (error) {
    console.error('Memory API error:', error);
    return NextResponse.json({
      success: false,
      message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
    }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get('action');

    if (action === 'stats') {
      const stats = await getMemoryStats();
      return NextResponse.json({
        success: true,
        stats,
      });
    }

    // Default: return all memories
    const memories = await getAllMemories();
    
    return NextResponse.json({
      success: true,
      memories,
      count: memories.length,
    });
  } catch (error) {
    console.error('Memory API error:', error);
    return NextResponse.json({
      success: false,
      message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
    }, { status: 500 });
  }
}
