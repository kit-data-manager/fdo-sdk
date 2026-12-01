## Class Structure

```mermaid
classDiagram
    class ReadOnlyFDORecord {
        PID: string | undefined
        FDO_Type: string | undefined
        FDO_Data: string | undefined
        FDO_Profile: string | undefined
    }
    
    class FDORecord {
        
    }
    
    class LocalFDORecord {
        localID: string
    }
    
    class CompleteFDORecord {
        PID: string
        FDO_Type: string
        FDO_Data: string
        FDO_Profile: string
    }
    
    namespace IdentifiableFDORecord {
        class LocalFDORecord
        class CompleteFDORecord
        class LocalCompleteFDORecord
    }
    
    class LocalCompleteFDORecord {
        PID: string
        localID: string
        FDO_Type: string
        FDO_Data: string
        FDO_Profile: string
    }
    
    
    ReadOnlyFDORecord <|-- FDORecord
    FDORecord <|-- LocalFDORecord
    FDORecord <|-- CompleteFDORecord
    LocalFDORecord <|-- LocalCompleteFDORecord
    CompleteFDORecord <|-- LocalCompleteFDORecord
```

