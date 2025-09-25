// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract EvidenceStorage {
    struct Evidence {
        address owner;
        string ipfsHash;
        string fileHash;
        string title;
        uint256 timestamp;
        bool exists;
    }

    mapping(uint256 => Evidence) public evidence;
    mapping(uint256 => mapping(address => bool)) public accessPermissions;
    mapping(address => uint256[]) public userEvidence;
    
    uint256 private nextEvidenceId = 1;
    
    event EvidenceStored(uint256 indexed evidenceId, address indexed owner, string ipfsHash);
    event AccessGranted(uint256 indexed evidenceId, address indexed requester);
    event AccessRevoked(uint256 indexed evidenceId, address indexed requester);

    modifier onlyEvidenceOwner(uint256 _evidenceId) {
        require(evidence[_evidenceId].exists, "Evidence does not exist");
        require(evidence[_evidenceId].owner == msg.sender, "Not the evidence owner");
        _;
    }

    modifier evidenceExists(uint256 _evidenceId) {
        require(evidence[_evidenceId].exists, "Evidence does not exist");
        _;
    }

    function storeEvidence(
        string memory _ipfsHash,
        string memory _fileHash,
        string memory _title
    ) public returns (uint256) {
        uint256 evidenceId = nextEvidenceId++;
        
        evidence[evidenceId] = Evidence({
            owner: msg.sender,
            ipfsHash: _ipfsHash,
            fileHash: _fileHash,
            title: _title,
            timestamp: block.timestamp,
            exists: true
        });
        
        userEvidence[msg.sender].push(evidenceId);
        
        emit EvidenceStored(evidenceId, msg.sender, _ipfsHash);
        
        return evidenceId;
    }

    function grantAccess(uint256 _evidenceId, address _requester) 
        public 
        onlyEvidenceOwner(_evidenceId) 
    {
        require(_requester != address(0), "Invalid requester address");
        require(!accessPermissions[_evidenceId][_requester], "Access already granted");
        
        accessPermissions[_evidenceId][_requester] = true;
        
        emit AccessGranted(_evidenceId, _requester);
    }

    function revokeAccess(uint256 _evidenceId, address _requester) 
        public 
        onlyEvidenceOwner(_evidenceId) 
    {
        require(accessPermissions[_evidenceId][_requester], "Access not granted");
        
        accessPermissions[_evidenceId][_requester] = false;
        
        emit AccessRevoked(_evidenceId, _requester);
    }

    function hasAccess(uint256 _evidenceId, address _requester) 
        public 
        view 
        evidenceExists(_evidenceId) 
        returns (bool) 
    {
        // Owner always has access
        if (evidence[_evidenceId].owner == _requester) {
            return true;
        }
        
        return accessPermissions[_evidenceId][_requester];
    }

    function getEvidence(uint256 _evidenceId) 
        public 
        view 
        evidenceExists(_evidenceId) 
        returns (Evidence memory) 
    {
        require(hasAccess(_evidenceId, msg.sender), "Access denied");
        
        return evidence[_evidenceId];
    }

    function getUserEvidence(address _user) 
        public 
        view 
        returns (uint256[] memory) 
    {
        return userEvidence[_user];
    }

    function getEvidenceCount() public view returns (uint256) {
        return nextEvidenceId - 1;
    }

    function verifyEvidence(uint256 _evidenceId, string memory _fileHash) 
        public 
        view 
        evidenceExists(_evidenceId) 
        returns (bool) 
    {
        require(hasAccess(_evidenceId, msg.sender), "Access denied");
        
        return keccak256(abi.encodePacked(evidence[_evidenceId].fileHash)) == 
               keccak256(abi.encodePacked(_fileHash));
    }
}
